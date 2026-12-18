// Check each public occurrence separately so a correct summary cannot hide a reversed card.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openTrackDesigns, openTrackDesignDetails, openTrackNiche, openTrackSwaps } from '../src/data/openTrack.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(resolve(root, path), 'utf8');
const manifestFile = 'data/protocols/wave6_canonical_arm_manifest.json';
const { arms } = JSON.parse(read('public/downloads/' + manifestFile));
const gate = read('public/downloads/docs/GATE-37-ARMZ-ENSC-ISLETSORT-V2-AND-2P24-PORTFOLIO-PROTOCOL.md');
const bp = read('src/data/blueprint.ts');
const row = (text, pattern) => {
  const matches = text.split('\n').filter(line => pattern.test(line));
  assert.equal(matches.length, 1, String(pattern));
  return matches[0];
};
const route = code => 'Route ' + code.slice(1);
const backup = arm => arm.allowed_routes.find(code => code !== arm.home_route);
const stage = (text, id) => text.split('const design' + (id === 'D' ? 'D1' : id) + 'Staged:')[1].split('\n};')[0];
const pair = (text, arm) => {
  assert.ok(text.includes(route(arm.home_route) + ' / ' + route(backup(arm))), text);
};
const origins = text => {
  assert.match(text, /reprogrammed fat cells/);
  assert.match(text, /clinical-grade embryonic stem cells/);
};

function checkCards(text, roster) {
  const z = stage(text, 'Z');
  const primary = route(roster.Z.home_route);
  const alternative = route(backup(roster.Z));
  assert.ok(row(z, /^  summary:/).includes('Home ' + primary + ', backup ' + alternative), 'Z summary home');
  const aim = row(z, /^  aim:/);
  assert.ok(aim.includes(primary + ' is the home route and ' + alternative + ' is the backup'), 'Z aim home');
  origins(aim);
  origins(row(z, /Gate 37 allows/));
  for (const id of ['Y', 'D', 'Z']) {
    pair(row(stage(text, id), /name: 'Route /), roster[id]);
  }
  const oxygen = row(text, /k: 'Early oxygen support'/);
  assert.ok(oxygen.includes('Y defaults to ' + route(roster.Y.home_route)), 'Y oxygen panel');
  for (const id of ['D', 'Z']) assert.ok(oxygen.includes('D and Z default to ' + route(roster[id].home_route)), id + ' oxygen panel');
  assert.match(oxygen, /Both routes are options for all three/);
}

test('home and allowed routes are separate fields across all Y/D/Z cards and Gate 37', () => {
  const science = resolve(process.env.OPENISLET_REPO ?? resolve(root, '../OpenIslet'), manifestFile);
  if (existsSync(science)) assert.deepEqual(JSON.parse(read(science)).arms, arms);
  for (const [id, home] of Object.entries({ Y: 'R3P', D: 'R4', Z: 'R4' })) {
    assert.equal(arms[id].home_route, home);
    assert.deepEqual(arms[id].allowed_routes, ['R3P', 'R4']);
    const entry = row(gate, new RegExp('^   - .*' + arms[id].product_id + '.*home '));
    assert.ok(entry.includes('home `' + home + '`, allowed `R3P/R4`'));
  }
  assert.match(gate, /non-PBMC seedline \(`ADIPOSE_CIPSC`\/`CLINICAL_HESC`\)/);
  checkCards(bp, arms);
  const flipped = structuredClone(arms);
  flipped.Z.home_route = 'R3P';
  assert.deepEqual(flipped.Z.allowed_routes, arms.Z.allowed_routes);
  assert.throws(() => checkCards(bp, flipped), /Z summary home/);
  for (const [from, to, message] of [
    ['Home Route 4, backup Route 3P.', 'Home Route 3P, backup Route 4.', /Z summary home/],
    ['Route 4 is the home route', 'Route 3P is the home route', /Z aim home/],
    ['Route 4 / Route 3P\', sub: \'Home omental', 'Route 3P / Route 4\', sub: \'Home omental', /Home omental/],
    ['D and Z default to Route 4', 'D and Z default to Route 3P', /oxygen panel/],
  ]) assert.throws(() => checkCards(bp.replace(from, to), arms), message);
});

test('Reference cards keep units, clinical limitations and rubric provenance', () => {
  const z = stage(bp, 'Z');
  assert.match(z, /no demonstrated intrinsic autoimmune protection.*zero credit/);
  assert.match(z, /Secondary reporting on Shi 2026.*full-text review/);
  assert.match(z, /rather than claiming intrinsic H3 immunity/);
  assert.doesNotMatch(z, /10655528|proving zero|autoantibody-negative/);
  for (const id of ['Y','Z']) {
    const card = stage(bp,id);
    assert.match(card, /Target native HLA-A, -B and -C/);
    assert.match(card, /Aim to remove endogenous classical HLA class I/);
    assert.doesNotMatch(card, /Switch off (HLA )?class I\b/);
  }
  assert.match(bp, /385,784 molecules\/cell/);
  const rubric = row(bp, /MONDO_0005147/);
  assert.match(rubric, /200.*121.*112 distinct germline-associated genes/);
  assert.match(rubric, /separate 34-entry.*FAS first and IL1R1 second.*Neither.*11 entries overlap.*7 of 16 exclusions by judgement/);
});

function verifySpec(spec) {
  const product = row(spec, /Historical Layer-1 Scenario A/);
  assert.match(product, /SA-FasL\/THBD.*ISLET1_DESIGN_A_V080_REF.*passive P04040.*Gate 34 does not apply/);
  assert.match(product, /ISLET1_DESIGN_A_V090_TBP_CANDIDATE.*reserved.*unregistered and non-executable/);
  for (const id of ['Y','D','Z']) {
    const line = row(spec, new RegExp('^\\*\\*Design ' + id + '.*' + arms[id].product_id));
    const matches = [...line.matchAll(/Route (3P|4)\b/g)].map(m => 'R' + m[1]);
    assert.deepEqual(matches.slice(0,2), [arms[id].home_route,backup(arms[id])]);
    if (id === 'Z') {
      origins(line);
      assert.match(line, /ADIPOSE_CIPSC.*CLINICAL_HESC.*Secondary reporting.*full-text review.*zero credit/);
      assert.doesNotMatch(line, /10655528|proving zero|autoantibody-negative/);
    }
  }
  assert.match(spec, /classical HLA class I.*34407395.*HLA-A2.*7517575.*intestinal tissue.*unknown/);
  assert.match(spec, /low but nonzero activity at rest.*baseline PD-L1.*separate Stage-0 lab checks/);
  assert.doesNotMatch(spec, /only when inflammation appears/);
  const promoter = row(spec, /0\.5UCOE-hPGK/);
  for (const pair of ['0.5UCOE-hPGK pair was 10.2% / 40.5%', '1.5A2UCOE-hPGK 10.9% / 33.1%',
    '1.2UCOE-hPGK 27.7% / 31.6%', '1.7UCOE-hPGK 20.4% / 30.4%']) assert.ok(promoter.includes(pair),pair);
  assert.match(promoter, /undifferentiated hiPSCs.*8.34 × 10⁸.*24 h exposure.*three weeks.*N_eff.*animal models.*heterogeneous resistance.*separate reporter model.*differ from CTCF/);
}

test('source specification keeps separate evidence scopes', () => verifySpec(read('src/data/spec-template.md')));
test('synchronised specification keeps separate evidence scopes', () => verifySpec(read('src/content/blueprint-spec.md')));

test('Open summaries map two proposed switches separately and limit the evidence to its endpoints', () => {
  for (const id of ['open-s', 'open-c', 'open-n']) {
    const summary = openTrackDesigns.find(d => d.id === id);
    assert.match(summary.safetySwitch, /iCasp8 at OSH-1, OpenSwitch-2 at OSH-2.*unmeasured/);
    const {loci} = openTrackDesignDetails.find(d => d.id === id);
    assert.match(loci.find(l => l.id.endsWith('-osh1')).action, /primary iCasp8/);
    assert.match(loci.find(l => l.id.endsWith('-osh2')).action, /OpenSwitch-2/);
  }
  assert.match(openTrackSwaps.find(s => s.area === 'Safety switch & safe sites').openChoice,
    /iCasp8 at OSH-1.*OpenSwitch-2 at OSH-2.*could fail together/);
  const locus = id => openTrackDesignDetails.flatMap(d => d.loci).find(l => l.id === id);
  const guard = locus('open-n-osh2');
  assert.match(guard.notes.join(' '), /untested.*insulators only/);
  assert.deepEqual(guard.pmids, ['11997516', '14645543', '11479593']);
  const bank = locus('open-z-ep');
  assert.deepEqual(bank.pmids, ['38684699', '41765034', '30661993']);
  assert.match(bank.notes.join(' '), /type 2 diabetes.*type 1.*2019.*glucose responses.*untested/);
  assert.match(openTrackNiche.map(r => r.v).join(' '), /earlier comparison included sCR1.*(?:Class 0|zero-drug) model excludes added biologics/);
});

