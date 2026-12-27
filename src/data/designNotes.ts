// Short reading labels for the existing Open and Reference drawings. Keep the
// historical keys that appear in public links and in the underlying tables.
export interface DesignNote {
  name: string;
  origin: 'own' | 'bank';
  source: string;
  aim: string;
  question: string;
  spec: string;
  scope: string;
}
export const openNotes: Record<string, DesignNote> = {
  'open-s': {
    name:'Open-S', origin:'own', source:'A person’s own cells',
    aim:'Avoid a mismatch with donor tissue.',
    question:'Could the original immune attack return?', spec:'spec-open-s', scope:'Primary model',
  },
  'open-n': {
    name:'Open-N', origin:'bank', source:'A shared cell bank',
    aim:'Supply many people from one donor line.',
    question:'Would the immune system tolerate these cells?', spec:'spec-open-n', scope:'Primary model',
  },
  'open-mir': {
    name:'Open-R', origin:'bank', source:'A shared donor bank',
    aim:'Use small RNA molecules and an immune signal to limit rejection.',
    question:'Would the signal protect the new cells?', spec:'spec-open-mir', scope:'Primary model · follow-on',
  },
  'open-z': {
    name:'Open-Z', origin:'bank', source:'A cell bank grown through an early stage called endoderm',
    aim:'Support the cells while they develop and get oxygen.',
    question:'Could enough oxygen reach the whole graft?', spec:'spec-open-z', scope:'Model uses a different variant',
  },
  'open-g': {
    name:'Open-G', origin:'own', source:'The person’s stomach lining',
    aim:'Turn stomach cells into insulin-producing cells.',
    question:'Would they make enough insulin?', spec:'spec-open-gins', scope:'On hold · included as a possibility',
  },
  'open-c': {
    name:'Open-C', origin:'bank', source:'A donor bank matched on one immune marker',
    aim:'Match a tissue marker called HLA-C.',
    question:'How much protection would a partial match offer?', spec:'spec-open-c', scope:'Reference Design C · licence required',
  },
  'open-m': {
    name:'Open-M', origin:'bank', source:'A regional bank of matched donors',
    aim:'Find a donor line that matches the recipient’s tissue type.',
    question:'Could a regional bank provide enough matches?', spec:'spec-open-m', scope:'Regional alternative · outside model',
  },
};
export const referenceNotes: Record<string, DesignNote> = {
  A: {name:'Design A',origin:'bank',source:'Donor-derived cells',aim:'Combine four gene edits with a protective environment.',question:'Could the cells survive the early immune response?',spec:'spec-designa',scope:'Reference design'},
  B: {name:'Design B',origin:'bank',source:'A donor bank matched on HLA-C',aim:'Keep a matched tissue marker.',question:'Would matching this marker help prevent rejection?',spec:'spec-designb',scope:'Reference · historical and staged versions'},
  X: {name:'Design X',origin:'bank',source:'Donor-derived cells',aim:'Add one change to the insulin gene in Design A.',question:'Would immune cells recognise fewer insulin fragments?',spec:'spec-designx',scope:'Historical reference'},
  Y: {name:'Design Y',origin:'bank',source:'A shared donor line',aim:'Protect the cells in a removable pouch.',question:'Could oxygen reach the cells inside the pouch?',spec:'spec-designy',scope:'Research proposal'},
  D1: {name:'Design D',origin:'own',source:'A person’s own cells',aim:'Limit the number of edits and avoid donor mismatch.',question:'Could the original immune attack return?',spec:'spec-designd',scope:'Research proposal'},
  Z: {name:'Design Z',origin:'bank',source:'Banked endoderm stem cells',aim:'Grow replacement cells from an early stage of development.',question:'Would the cells respond reliably to changes in blood sugar?',spec:'spec-designz',scope:'Research proposal'},
};
