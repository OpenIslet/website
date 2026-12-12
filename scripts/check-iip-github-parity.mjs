#!/usr/bin/env node
// Fail-closed IIP-to-GitHub parity guardrail.
// Verifies that every folded-in IIP in src/data/contributions.json (and src/data/changelog.json)
// actually exists on github.com/OpenIslet/openislet/issues with matching closed/reviewed state,
// matching outcome:* label for rec.outcome.kind, non-zero comment count (fast mode checks comment
// presence rather than body text), and (from IIP-0073 onward) embedded Box-1 Draft + Blind Box-2 Review blocks.
//
// Usage:
//   node scripts/check-iip-github-parity.mjs
//   GITHUB_TOKEN=... node scripts/check-iip-github-parity.mjs
//   node scripts/check-iip-github-parity.mjs --pre-close   # allow open/queued issues before closing step
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const preClose = process.argv.includes('--pre-close');
const repo = process.env.OPENISLET_GITHUB_REPO ?? 'OpenIslet/openislet';
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

const contributions = JSON.parse(readFileSync(join(root, 'src/data/contributions.json'), 'utf8'));
const changelog = JSON.parse(readFileSync(join(root, 'src/data/changelog.json'), 'utf8'));

const OUTCOME_LABEL_BY_KIND = {
  changed_blueprint: 'outcome:changed-blueprint',
  dead_end: 'outcome:dead-end',
  evidence: 'outcome:evidence',
  open_question: 'outcome:open-question',
  later: 'outcome:later',
  not_taken_up: 'outcome:not-taken-up',
  already_covered: 'outcome:already-covered',
};

const problems = [];

// 1. Offline parity: every changelog contribution IIP must exist in contributions.json
const contribById = new Map();
for (const rec of contributions) {
  if (!/^IIP-\d{4}$/.test(rec.id)) {
    problems.push(`Invalid contribution ID format in contributions.json: ${rec.id}`);
    continue;
  }
  if (contribById.has(rec.id)) {
    problems.push(`Duplicate contribution ID in contributions.json: ${rec.id}`);
  }
  contribById.set(rec.id, rec);
}
for (const entry of changelog) {
  if (entry.contribution && !contribById.has(entry.contribution)) {
    problems.push(`changelog.json cites ${entry.contribution} which is missing from src/data/contributions.json`);
  }
}

// 2. Fetch all issues from OpenIslet/openislet in minimal paginated calls (1 call per 100 issues)
async function fetchAllIssues() {
  const issues = new Map();
  let page = 1;
  const headers = {
    'accept': 'application/vnd.github+json',
    'user-agent': 'openislet-iip-parity-guard',
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  };
  while (true) {
    const url = `https://api.github.com/repos/${repo}/issues?state=all&per_page=100&page=${page}`;
    const res = await fetch(url, { headers });
    if (!res.ok) {
      const msg = await res.text().catch(() => '');
      throw new Error(`GitHub API ${res.status} on ${url}: ${msg.slice(0, 200)}`);
    }
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    for (const item of batch) {
      if (item.pull_request) continue; // Only issues carry IIP numbers
      issues.set(item.number, item);
    }
    if (batch.length < 100) break;
    page += 1;
  }
  return issues;
}

const ghIssues = await fetchAllIssues();
let checked = 0;

for (const rec of contributions) {
  const m = /^IIP-(\d{4})$/.exec(rec.id);
  if (!m) continue;
  const num = Number(m[1]);
  if (num === 1) continue; // IIP-0001 is the founding blueprint (no GitHub issue #1)

  checked += 1;
  const iss = ghIssues.get(num);
  if (!iss) {
    problems.push(`${rec.id} is listed in src/data/contributions.json but GitHub issue #${num} does NOT exist on ${repo}!`);
    continue;
  }

  const labels = new Set((iss.labels ?? []).map((l) => (typeof l === 'string' ? l : l.name)));
  const body = String(iss.body ?? '');

  // Strict Box-1 + Blind Box-2 requirement on all new IIPs from IIP-0073 onward
  if (num >= 73) {
    if (!body.includes('<summary>Draft</summary>')) {
      problems.push(`${rec.id} (#${num}) is missing the Box-1 <summary>Draft</summary> block.`);
    }
    if (!body.includes('<summary>Blind review</summary>')) {
      problems.push(`${rec.id} (#${num}) is missing the Blind Box-2 <summary>Blind review</summary> block.`);
    }
    if (!body.includes('AI tools (self-reported):')) {
      problems.push(`${rec.id} (#${num}) is missing the "AI tools (self-reported):" header line.`);
    }
  }

  const isDecided = rec.status === 'merged' || rec.outcome !== null;
  if (isDecided && !preClose) {
    if (iss.state !== 'closed') {
      problems.push(`${rec.id} (#${num}) is marked ${rec.status} in contributions.json but GitHub issue #${num} is still OPEN.`);
    }
    if (!labels.has('status:reviewed') && !labels.has('status:closed-triage')) {
      problems.push(`${rec.id} (#${num}) is missing label "status:reviewed" (labels: ${[...labels].join(', ') || 'none'}).`);
    }
    const expectedOutcomeLabel = rec.outcome?.kind ? OUTCOME_LABEL_BY_KIND[rec.outcome.kind] : null;
    if (rec.outcome?.kind && !expectedOutcomeLabel) {
      problems.push(`${rec.id} (#${num}) has unknown outcome.kind "${rec.outcome.kind}" in contributions.json.`);
    } else if (expectedOutcomeLabel) {
      const outcomeLabels = [...labels].filter((l) => l.startsWith('outcome:'));
      if (outcomeLabels.length > 0 && !labels.has(expectedOutcomeLabel)) {
        problems.push(
          `${rec.id} (#${num}) has outcome.kind="${rec.outcome.kind}" (expected "${expectedOutcomeLabel}") but GitHub issue carries ${outcomeLabels.join(', ')}.`,
        );
      } else if (outcomeLabels.length === 0 && !labels.has('status:closed-triage') && ![...labels].some((l) => l.startsWith('decision:'))) {
        problems.push(
          `${rec.id} (#${num}) is missing expected label "${expectedOutcomeLabel}" (labels: ${[...labels].join(', ') || 'none'}).`,
        );
      }
    } else {
      const hasOutcomeLabel = [...labels].some((l) => l.startsWith('outcome:') || l.startsWith('decision:') || l === 'status:closed-triage');
      if (!hasOutcomeLabel) {
        problems.push(`${rec.id} (#${num}) is missing an "outcome:*" label (labels: ${[...labels].join(', ') || 'none'}).`);
      }
    }
    if ((iss.comments ?? 0) < 1) {
      problems.push(`${rec.id} (#${num}) has 0 comments — official closing comment is missing.`);
    }
  }
}

if (problems.length > 0) {
  console.error(`IIP GitHub parity FAILED (${problems.length} issue(s) against ${repo}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

console.log(`IIP GitHub parity: OK (${checked} IIPs verified against ${repo}${preClose ? ', pre-close mode' : ''}).`);
