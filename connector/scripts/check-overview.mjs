// Exercise the same assertions against a real MCP reply in memory and after deployment.
import assert from 'node:assert/strict';

export function checkOverview(reply, instructions, release, odds, meta) {
  const data = reply.structuredContent;
  const version = data?.version;
  const counts = data?.counts;
  const primary = data?.odds?.open_designs?.primary_open_pathway;
  const revision = release.specRevision;
  assert.ok(!reply.isError && version && counts && primary, 'Missing MCP overview');
  assert.ok(typeof meta.generation === 'string' && meta.generation.length > 0, 'Missing local generation');
  assert.equal(version.generation, meta.generation, 'Active MCP generation differs from the local build');
  for (const k of ['draft_revision', 'last_updated']) {
    assert.ok(revision[k] && version[k] === revision[k] && meta[k] === revision[k], k);
  }
  const c = release.counts;
  for (const k of ['studies', 'findings', 'cegStudies', 'cegRecords', 'cegBibliography', 'scoringInGraph']) {
    assert.ok(Number.isSafeInteger(c[k]) && counts[k] === c[k], 'Stale MCP count ' + k);
  }
  assert.equal(counts.ceg_studies, c.cegStudies);
  assert.equal(counts.expandedCEG?.publications, c.cegBibliography);
  assert.equal(counts.expandedCEG?.studies, c.cegRecords);
  const p = odds.portfolioScenarios;
  const five = p.primaryOpenPathwayZeroLifelongIsPct;
  const four = p.primaryOpenPathwayExOpenGPct;
  assert.equal(primary.five_design_including_open_g_pct, five);
  assert.equal(primary.four_design_without_open_g_pct, four);
  assert.equal(data.odds.open_designs.zero_drug_foundation_four_design_pct, p.zeroDrugFoundationFourDesignUnchangedIip85Pct);
  assert.match(instructions, /get_blueprint_overview/);
  assert.match(instructions, /https:\/\/openislet\.org\/facts\b/);
  const text = reply.content.map(item => item.text).join('\n');
  assert.ok(text.startsWith(data.summary) && text.includes('typed evidence records'));
  const fmt = n => n.toLocaleString('en-GB');
  for (const value of [
    'Islet-1', revision.draft_revision, revision.last_updated,
    fmt(c.cegBibliography) + ' sources', fmt(c.cegRecords) + ' study and report records',
    fmt(c.studies) + ' study records', fmt(c.scoringInGraph) + ' have a matching PubMed ID',
    'held Open-G (' + five.toFixed(2) + '%)', 'without Open-G (' + four.toFixed(2) + '%)',
    'short course of anti-rejection drugs', 'planned complete withdrawal', 'cannot predict a cure rate',
    'https://openislet.org/facts', 'https://openislet.org/llms.txt',
  ]) assert.ok(data.summary.slice(0, 1500).includes(value), 'Missing in MCP opening: ' + value);
}
