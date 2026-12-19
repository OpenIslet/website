import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { checkFacts, snapshot } from '../scripts/check-project-facts.mjs';

function fixture() {
  const v={draft_revision:'r42',latest_iip:'i42',latest_decision:'d7',last_updated:'2026-01-23'};
  const counts={studies:13,cegRecords:78,cegBibliography:157,scoringInGraph:9,findings:101,cegStudies:49};
  const hash=t=>createHash('sha256').update(t).digest('hex');
  const generation='gen-1122334455667788';
  const readme='https://openislet.org/facts https://openislet.org/llms.txt\n'+snapshot(v.last_updated,counts)+
    '\nThe **Primary Open Pathway** model **66.86%** and **66.26%** without Open-G on hold\n**59.01%** complete withdrawal';
  const text='r42 23 January 2026 13 78 157 66.86% 66.26% complete withdrawal Open-G on hold 101 59.01% Neither is a patient success rate';
  const pack=text+' /files/'+generation+'/README.md /facts /llms.txt Neither predicts';
  return {
    readme,text,pack,html:text,release:{counts,specRevision:v},meta:{generation,...v},
    odds:{primaryOpenPathwayZeroLifelongIsPct:66.86,primaryOpenPathwayExOpenGPct:66.26,zeroDrugFoundationFourDesignUnchangedIip85Pct:59.01},
    published:{generation,entries:[{path:'README.md'}]},
    catalog:{entries:[{path:'README.md',sha256:hash(readme),shipped_in_r2:true}]},
    overview:{release:{...v},counts:{...counts},odds:{open_designs:{primary_open_pathway:{
      five_design_including_open_g_pct:66.86, four_design_without_open_g_pct:66.26}, zero_drug_foundation_four_design_pct:59.01}}},
    start:'data-pack-sha256="'+hash(pack)+'" data-line="Read https://openislet.org/openislet-starter-pack.md (r42) /facts /llms.txt This guide uses r42. This guide uses r42.'
  };
}

test('A coherent release passes and mismatched or incomplete surfaces stop release',()=>{
  checkFacts(fixture());
  for (const mutate of [
    x=>x.published.generation='gen-ffeeddccbbaa9988',
    x=>x.published.pendingR2=[{path:'README.md'}],
    x=>x.published.entries=[],
    x=>x.catalog.entries[0].sha256='0'.repeat(64),
    x=>x.overview.release.draft_revision='old',
    x=>x.overview.counts.scoringInGraph--,
    x=>x.overview.odds.open_designs.primary_open_pathway.five_design_including_open_g_pct--,
    x=>x.html=x.html.replace('23 January','23 February'),
    x=>x.text=x.text.replace('157','155'),
    x=>x.start=x.start.replace('This guide uses r42.','Previous release.'),
    x=>x.pack+='stale footer',
    x=>x.readme=x.readme.replace('157','10'),
    x=>{
      x.readme+='\n## More detail\nThe current six-design model';
      x.catalog.entries[0].sha256=createHash('sha256').update(x.readme).digest('hex');
    },
  ]) {
    const x=fixture();
    mutate(x);
    assert.throws(()=>checkFacts(x), String(mutate));
  }
});
