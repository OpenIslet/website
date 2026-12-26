// These are reading notes for the published analysis. They do not enter the
// frozen evidence, count as additional independent studies or carry a vote.
import { v2 } from './origins-papers/series';
import { claims } from './origins-claims';

type Observation = { text:string; section:string };
type Update = {
  step:number;
  lead:string;
  evidence:string;
  limit:string;
  question:string;
  sections:readonly string[];
  observations:Readonly<Record<string,Observation>>;
};
export const updates:readonly Update[]=[
  {
    step:1,
    lead:'In lung cells, the gap pattern returned when researchers restored active RNase L. Whether this enzyme cuts insulin RNA in beta cells remains open.',
    evidence:'In a human lung cell line, researchers compared two forms of RNase L. The targeted search found 27 matches after cells received the active enzyme and none with the inactive form.',
    limit:'The two lung cell studies came from one laboratory. The insulin measurements came from a different system. Other enzymes, stress and sample preparation could leave similar marks in islets.',
    question:'Did RNase L itself make the cuts at the insulin sites in human beta cells?',
    sections:['rnase-l','genetics'],
    observations:{
      '1.3':{section:'rnase-l',text:'Restoring active RNase L gave 27 targeted matches versus none with the inactive enzyme. A broader search gave 115 versus 3. The searches overlap and their counts cannot be added.'},
      '1.4':{section:'genetics',text:'Three antiviral genes produced more RNA in the stem-cell model with the IFIH1 risk variant. Both batches shared one genetic background. The study measured RNA abundance and could not tell whether RNase L cut insulin RNA.'},
      '1.7':{section:'summary',text:'Gaps in insulin RNA copies and in messages for ribosomal proteins clustered in the same droplets. This links the observations, but a shared preparation effect could also produce clustering.'}
    }
  },
  {
    step:2,
    lead:'In two islet samples, insulin gaps were more common where the viral signal was stronger. When the gaps formed remains open.',
    evidence:'Within each sample, droplets with more viral material more often contained a gap. After matching similar droplets, the smallest differences were 35 extra droplets with a gap in 296 pairs in one sample and 14 in 89 pairs in the other.',
    limit:'Other insulin gaps rose by almost as much in one comparison. Some gaps in another gene also appeared in cell extracts. The data cannot establish a minimum share that formed inside living cells.',
    question:'Can the same insulin join be found inside a preserved beta cell and in the original RNA, with checks for changes during sample preparation?',
    sections:['droplets','genetics','timing'],
    observations:{
      '2.4':{section:'droplets',text:'In one broader comparison, the six gaps increased by 16.70 percentage points and other insulin gaps with related ends increased by 16.65 points. The rise was not specific to the six.'},
      '2.7':{section:'timing',text:'Three pairs of RPL28 gap boundaries matched between lung cells and cell extracts. The paper describes two in the main text and a third in the supplement. This leaves open the possibility that some joins formed after cells broke open.'},
      '2.11':{section:'droplets',text:'Across the allowed matches in two selected samples, the smallest excesses were 35 positive droplets in 296 pairs and 14 in 89. The association was less consistent at other times. These pairs come from within samples.'},
      '2.12':{section:'genetics',text:'A reader asked how often donors shared gap sites. Across seven donors, the difference narrowed when the comparison accounted for how many distinct sites each sample was likely to reveal. The original averages remain unconfirmed.'},
      '2.13':{section:'sites',text:'Twenty sites outside insulin matched between islet RNA copies and RNA read directly in lung cells. Matching positions across tissues cannot date an insulin join in a beta cell.'},
      '2.15':{section:'genetics',text:'A recount confirmed a reader’s observation in one sample. In this analysis, the marker at position 400 appeared in 47 of 55 tags with the 59-base gap and 63 of 115 with the 93-base gap. A nearby marker varied with it. Copying effects remain possible.'}
    }
  },
  {
    step:3,
    lead:'One reverse-order insulin reading passed the stricter check in human islets. Reverse order alone cannot establish that RNA formed a ring.',
    evidence:'Reverse-order readings increased in two human cell lines. In primary islets, two readings shared one reverse insulin join. Only one passed the stricter quality check.',
    limit:'A separate set of resting islets showed no match at this site under the strict criteria. A reversed sequence can also occur in a molecule with open ends. The outer pieces could rejoin without a ring forming.',
    question:'Does an independent measurement show that the two ends of the same RNA molecule meet in a closed ring?',
    sections:['rnase-l','tests'],
    observations:{
      '3.7':{section:'rnase-l',text:'The search in primary islets found two readings at one reverse insulin boundary. One survived the stricter quality check. This separate islet observation cannot establish that either candidate from the beta-cell line was circular.'}
    }
  },
  {
    step:4,
    lead:'In lung cells, 47 of 49 selected ribosome positions matched a predicted stop. The closest comparison expected 45 matches. This test cannot settle what happens to insulin in beta cells.',
    evidence:'Ribosomes read RNA to make protein. Among 271 comparisons beyond a join, 49 predicted a stop in one of the two positions tested. Ribosomes matched the first position in 25 cases and the second in 22.',
    limit:'Three runs supplied 38 of the 49 observations. After close matching, only four of the 49 positions could vary. Reading could also continue briefly after a cell breaks open.',
    question:'Can a ribosome be located beyond a verified insulin join in a human beta cell before the cell is broken open?',
    sections:['decoding','timing'],
    observations:{
      '4.1':{section:'decoding',text:'In the lung cell data, 47 of 49 selected arrangements agreed with the predicted stop position. The 49 were selected from 271 comparisons. They do not represent 49 independent experiments.'},
      '4.2':{section:'timing',text:'Ribosomes matched 47 of 49 predicted stops. The closest comparison expected 45 matches. Only four could vary after matching. The result cannot tell us how many joins formed before cells were broken open.'},
      '4.5':{section:'decoding',text:'None of the six insulin gaps predicts a stop in the two positions tested. In a beta-cell line, two copies with a forward insulin gap were collected with ribosomes, but the study could not locate those ribosomes on the message.'}
    }
  },
  {
    step:5,
    lead:'No search confirmed that a beta cell displays a fragment from an insulin join. An ordinary protein fragment better explained a separate lead.',
    evidence:'Six of the 16 predicted insulin fragments span a proposed join. The searches looked for physical evidence that cells display such fragments on their surface.',
    limit:'Two disputed measurements fit an ordinary, chemically modified fragment of chromogranin A better than the proposed alternative. This removes one lead. Rare fragments and types of display molecule missing from the studies could still escape detection.',
    question:'Does a human beta cell naturally display a fragment that can be traced specifically to the altered insulin message?',
    sections:['immune','tests'],
    observations:{
      '5.1':{section:'immune',text:'Six predicted fragments cross a proposed join. A prediction that a fragment could bind an HLA display molecule cannot tell us whether beta cells make or display it.'},
      '5.4':{section:'immune',text:'No accepted insulin fragment could be traced uniquely to a proposed join. The searches covered only some HLA types, and rare fragments may fall below the detection limit.'},
      '5.5':{section:'immune',text:'A separate check of the proposed CHGA-204 match found that an ordinary oxidised fragment of chromogranin A better explained both measurements. This candidate no longer counts as evidence for a new product.'}
    }
  },
  {
    step:6,
    lead:'Whether T cells recognise these particular fragments and start an attack on beta cells remains untested.',
    evidence:'T cells can recognise unusual insulin fragments made in other ways. That gives a reason to investigate the proposed route, but the target would first have to be identified on a beta cell.',
    limit:'A response detected after beta cells have been injured could be a consequence of damage. It would not establish what started the attack.',
    question:'Do T cells recognise the same naturally displayed fragment early enough to help explain the onset of autoimmunity?',
    sections:['immune','assessment'],
    observations:{}
  }
];

const sections=new Set(v2.paper.chapters.map(chapter=>chapter.id));
const ids=new Set(claims.map(claim=>claim.id));
const notes=new Map<string,Observation>();
if (updates.length!==6) throw Error('Expected six ORIGINS-001 updates');
for (const [i,update] of updates.entries()) {
  if (update.step!==i+1 || !update.sections.length || update.sections.some(id=>!sections.has(id))) throw Error('Invalid v2 step or paper link');
  for (const [id,note] of Object.entries(update.observations)) {
    if(!id.startsWith(update.step+'.') || !ids.has(id) || notes.has(id) || !sections.has(note.section)) throw Error('Invalid v2 claim link '+id);
    notes.set(id,note);
  }
}
export const noteFor=(id:string)=>notes.get(id);
export const sourceFor=(id:string)=>({
  label:v2.paper.chapters.find(chapter=>chapter.id===id)!.label,
  href:v2.pinned+'#'+id
});

