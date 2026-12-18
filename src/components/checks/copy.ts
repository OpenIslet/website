import { type ClaimDisplayCard, findingBadge, checksSnapshot, getTransportDisplayMode } from '../../data/checks';

// Editorial text is keyed by identity, never by row position. The checked record and its
// evidence boundaries stay verbatim in the disclosure. New records need a copy review.
const copy: Record<string, [string,string,string]> = {
  'CLM-S4-HOLD-GATE46-OPENC': ['On hold', 'Open-C still needs a licence', 'The project needs a signed agreement with Kyoto University’s CiRA before this version can move forward.'],
  'CLM-S4-HOLD-GATE49-OPENFOKI': ['On hold', 'Two versions of the editing tool are on hold in the US', 'Patent questions affect the newer OpenFokI versions. The earlier version is provisional and still needs lab checks.'],
  'CLM-S4-HOLD-GATE47-4AOPENV3': ['On hold', 'The delivery device needs testing under pressure', 'We still need to measure how well the device works as fluid flows through it and what pressure it can withstand.'],
  'CLM-S4-HOLD-GATE48-OPENSWITCH2': ['On hold', 'The safety switches need testing together', 'Evidence from different batches cannot tell us whether the safeguards work together in the same cells.'],
  'CLM-S4-HOLD-GATE52-OPENN': ['On hold', 'Human immune cells could attack the graft', 'Open-N and Open-Z need tests with human immune cells that can kill or engulf the replacement cells.'],
  'CLM-S4-CONTRA-01-DEC166-167': ['Conflict', 'The documents disagree on the latest decision', 'Some pages cite a newer decision while the release summary still points to an earlier one.'],
  'CLM-S4-CONTRA-02-README-X-SCORE': ['Conflict', 'The figures for Design X disagree', 'The project overview and the design register give slightly different estimates. The discrepancy is still open.'],
  'CLM-S4-CONTRA-04-DESIGN-A-GATE34': ['Conflict', 'A required test is linked to different versions of Design A', 'One document assigns it to the reference design. Another reserves it for a later version.'],
  'CLM-S4-CONTRA-05-ALLOWLIST-CI-YML': ['Conflict', 'The lists of public files differ', 'A file in the release is missing from the list used by a privacy check. The lists need to agree.'],
  'CLM-S4-P0-4-PGK1-SHARED-PROMOTER': ['Shared risk', 'One fault could disable both safety switches', 'The design gives both switches some of the same controls. We cannot count them as independent safeguards.'],
  'CLM-S4-EMP-CELLGEMMA-STEP0': ['Failed test', 'CellGemma missed its targets', 'The AI model fell short on both parts of its initial test. Its predictions are withheld from the comparison.'],
  'CLM-S4-WARN-GY037': ['Caution', 'The restriction on CellGemma can be reviewed', 'The benchmark limits how we use this tool. It tells us nothing conclusive about how the cells behave.'],
  'CLM-S4-WARN-GY042': ['Caution', 'Both switches use the same DNA control', 'A shared stretch of DNA could make the switches respond to the same fault. This is a precaution pending lab evidence.'],
  'CLM-S4-WARN-GY043': ['Caution', 'Two designs lack a signal that can calm immune cells', 'Open-N and Open-Z may still be vulnerable to attack. The check flags a possibility that needs testing.'],
  'CLM-S4-WARN-GY044': ['Caution', 'A change to the proteins could affect both switches', 'A common chemical signal might alter both safeguards after the cell makes them. This is a hypothesis.'],
  'CLM-S4-P0-2A-OPEN-ROUTES-CONDITIONAL': ['Unresolved', 'A shared delivery method still has conditions', 'Several methods appear in all three designs. Required checks remain open for the combinations.'],
  'CLM-S4-EXPL-IIP0074-WS5A': ['Unresolved', 'Earlier protein simulations remain unconfirmed', 'The public check covers the protein sequences. We could not independently verify the earlier simulation results here.'],
  'CLM-STAGE6-RETRO-BETAAIR-NCT02064309': ['Case note', 'βAir reported different time windows', 'Which outcome counts depends on when it was measured. We cannot isolate the effect of diffusion from the other factors.'],
  'CLM-STAGE6-RETRO-PECDIRECT-NCT03163511': ['Case note', 'PEC-Direct counted devices and people separately', 'A result per removed device answers a different question from a result per person. Two reports cover the same trial.'],
  'CLM-STAGE6-RETRO-VX264-NCT05791201': ['Case note', 'VX-264 lacks the details needed for a simulation', 'Key features of the device were unavailable. We left the inputs blank and drew no conclusion.'],
  'CLM-S4-EXACT-REG-PINS-001': ['File match', 'The registered source files match', 'The files are identical to the recorded copies. This checks the documents alone.'],
  'CLM-S4-EXACT-TOPO-DISJOINT-002': ['Rule check', 'No test is both required and forbidden', 'The rules agree on this point. Some design and test combinations still have no classification.'],
  'CLM-S4-P0-1C-OPENS-V2-COHERENT': ['File match', 'The Open-S records refer to the same version', 'The records agree on the product, revision and delivery route. The lab holds remain in place.'],
  'CLM-S5-MODEL-TRANSPORT-SHUTOFF-001': ['Simulation', 'How closely do the insulin calculations agree?', 'These comparisons test the mathematics of a simulated fall in insulin output. We still need measurements from a physical device.'],
  'CLM-S4-P0-1A-OPENS-V1-VS-V2': ['Example', 'Borrowing results from an older Open-S design', 'The check rejects an attempt to use evidence from the archived version for its replacement.'],
  'CLM-S4-P0-1B-DESIGN-A-V080-VS-V090': ['Example', 'Combining two versions of Design A', 'The reference design and a newer candidate have different requirements. Their records must stay separate.'],
  'CLM-S4-P0-2B-ALLO-R4-DISJOINT': ['Example', 'Choosing a route that the designs exclude', 'A proposed delivery method is on hold for both Open-N and Open-C. Combining them cannot remove that restriction.'],
  'CLM-S4-P0-3-GATE49-SCOPE-HONESTY': ['Example', 'Asking a narrow DNA test for a broad guarantee', 'Looking for small changes cannot rule out larger rearrangements or establish that the whole genome is intact.'],
};

export function describe(claim: ClaimDisplayCard) {
  const item = copy[claim.claim_id];
  if (!item) return [findingBadge(claim.state.finding).text, 'Record awaiting editorial review', claim.display_prose];
  if (claim.claim_id === 'CLM-S5-MODEL-TRANSPORT-SHUTOFF-001') {
    const labels = {current_failed: 'Failed check', stale: 'Out of date', open_prior_concerns: 'Open concerns', verified: 'Simulation'};
    return [labels[getTransportDisplayMode(checksSnapshot)], item[1], item[2]];
  }
  return item;
}
