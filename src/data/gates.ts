// The five survival tests ("gates" in the blueprint). Test 2 has two parts: 2A (rejection of donor cells)
// and 2B (autoimmune attack), so the scoring model has six factors across five tests.
// Plain-English copy. Gene names appear in the explanation so scientists can see exactly what is meant.

export interface TestPart {
  code: string;
  title: string;
  text: string;
}

export interface Gate {
  /** Test number, 1 to 5. Also the ring on the hero picture. */
  n: number;
  /** The id used in release.json scores and in the blueprint. */
  id: string;
  short: string;
  name: string;
  ask: string;
  /** What the test is, in plain English. */
  explain: string[];
  /** Test 2 only. */
  parts?: TestPart[];
}

export const gates: Gate[] = [
  {
    n: 1,
    id: '1',
    short: 'Insulin response',
    name: 'Insulin that responds to blood sugar',
    ask: 'Do the cells release insulin in the right amount when blood sugar rises, and stop quickly when it falls?',
    explain: [
      'A healthy pancreas gives a quick burst of insulin when sugar rises, then a steady supply, and shuts off fast when sugar drops. The new cells have to do the same, or blood sugar swings too high or too low.',
      'Small clusters need several kinds of islet cells working together (about 60% beta, 30% alpha and 10% delta) so every cell gets oxygen, releases insulin when sugar rises, and shuts off within about 3 minutes of sugar falling.',
      'Technical detail for researchers: matured in ALK5i-free Stage-7 culture with washed ZM447439 (GY-024) and checked on two-clock, two-pulse glucose challenges with adult-islet controls and inert-tracer alignment (beta-rich 70:20:10 mixes gated on measured per-beta insulin output and preserved glucagon response).',
    ],
  },
  {
    n: 2,
    id: '2',
    short: 'Rejection and autoimmunity',
    name: 'The immune system’s long-term attack',
    ask: 'Can the cells avoid being attacked as foreign by the patient’s T cells and antibodies, and by the same autoimmune attack that caused the diabetes?',
    explain: [
      'There are two separate threats here, and the cells must beat both.',
    ],
    parts: [
      {
        code: '2A',
        title: 'Rejection of donor cells',
        text: 'Cells from a donor carry ID flags (HLA proteins) that T cells and antibodies use to spot “not me”. Switching off the genes that build those flags (B2M and CIITA, screened on paper against population variant data, with 30x donor-bank genome sequencing required before lab builds) is meant to make the cells much harder to recognise.',
      },
      {
        code: '2B',
        title: 'The autoimmune attack',
        text: 'Type 1 diabetes began when the immune system learned to attack beta cells, and it still remembers. Even if the cells hide their flags, the patient’s own immune cells can pick up debris from the graft and restart the attack, including after temporary protective coatings wear off. Small clusters, a pre-built blood supply, and post-coating immune checks are meant to leave less debris behind.',
      },
    ],
  },
  {
    n: 3,
    id: '3',
    short: 'Early immune attack',
    name: 'Early attack by natural killer cells, macrophages and blood reactions',
    ask: 'In the first hours, are the cells protected from natural killer cells, macrophages, and the clotting and inflammation that blood contact can trigger?',
    explain: [
      'Cells that have lost their ID flags can look suspicious. Natural killer cells check for those flags, antibodies can still flag cells for CD16+ killer immune cells even when complement is quiet, and macrophages eat cells that don’t carry a “don’t eat me” signal. Blood contact can also set off clotting and inflammation.',
      'One example is Reference Design A, which proposes two protective signals from the very first hour: HLA-E (to calm natural killer cells) and CD47 (a “don’t eat me” signal for macrophages). Other designs—including the Open designs—use different approaches; all still need Stage-0 testing alongside paired intact-and-depleted serum antibody-killer checks from hour zero.',
    ],
  },
  {
    n: 4,
    id: '4',
    short: 'Cell stress',
    name: 'Survival under stress',
    ask: 'Can the cells survive inflammation, killer-cell toxins, insulin-making stress and low oxygen, without dying or losing their identity?',
    explain: [
      'Even when nothing attacks them directly, an inflamed graft can kill beta cells, build up toxic IAPP amyloid clumps over weeks, or make cells forget how to make insulin. Killer cells also fire a toxin, granzyme B, into their targets.',
      'As one example, Reference Design A proposes an edit at the CXCL10 gene (which switches on during inflammation) to trigger two protections only when inflammation appears: SERPINB9 (to block granzyme B) and PD-L1 (a “back off” signal for T cells). Other designs use different local calming signals; all require resting and inflamed RNA checks (plus retained AAV-ITR RNA checks) and 72-hour, Day-28 and Day-84 amyloid checks alongside viable beta-cell mass.',
    ],
  },
  {
    n: 5,
    id: '5',
    short: 'Oxygen and safety',
    name: 'Oxygen supply and safety switch',
    ask: 'Do the cells get oxygen in the first 3 days, and can they be removed or destroyed on command if needed?',
    explain: [
      'A new graft has no blood vessels at first, so cells can run out of oxygen in the first 3 days. The baseline design uses small clusters, pre-built blood-vessel fragments and a layer that releases oxygen; 3D transport checks gate unrounded worst-face oxygen across ordered microwells (comparing dose-matched 80 µm vs 100 µm clusters), wet-sieved calcium-peroxide beads of 50 µm or less with two-timepoint macroscopic planar lamina-face recombinant human catalase (P04040) barrier films at least 20 µm thick (coupled on the exact same physical lot with empirical 336-hour half-life, Hour 0–24 oxygen anti-lag, burst peroxide and open-sink perfusion under Gate 31 / IIP-0045), alongside a 140 µm bead-free sheet comparator and separated Day-30/90 retrieval vs zero-event cell-shedding checks. Even so, the margin is thin if our assumptions are pessimistic, and nothing has been measured yet.',
      'Each design needs a way to remove the graft if something goes wrong. Design A proposes an iCasp9 switch at AAVS1, triggered by AP1903. Design D uses iCasp8, Y and Z use SafeCell-2.0, and the three core open designs pair two human switches including OpenSwitch-2. No design has shown that its switches work in every graft cell. Batches with more than 138.3 IU of mature stored insulin require full Gate 0S burst and dump safety checks.',
    ],
  },
];

/** Names for the scores in release.json, which are keyed by test id including 2A and 2B. */
export const testLabels: Record<string, string> = {
  '1': 'Test 1 · Insulin response',
  '2A': 'Test 2A · Rejection of donor cells',
  '2B': 'Test 2B · Autoimmune attack',
  '3': 'Test 3 · Early immune attack',
  '4': 'Test 4 · Cell stress',
  '5': 'Test 5 · Oxygen and safety',
};

export const testShort: Record<string, string> = {
  '1': 'Insulin response',
  '2A': 'Rejection of donor cells',
  '2B': 'Autoimmune attack',
  '3': 'Early immune attack',
  '4': 'Cell stress',
  '5': 'Oxygen and safety',
};
