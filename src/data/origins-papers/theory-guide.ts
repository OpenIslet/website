// Plain-language reading guide to ORIGINS-000 v0.6, the mechanism diagram, Box 1 and the mechanism register.
// Hit areas follow the panels in Figure 1 (492 × 474). Page numbers refer to
// the versioned PDF. Finding numbers follow Box 1, not the supplement's IDs.
export const links = [
  {
    id: 'M01', title: 'Inherited risk', frame: '1,1,490,44', page: 5, finding: 11,
    idea: 'A beta cell makes insulin from a larger protein. Some T cells can recognise pieces of that protein. Our genes can influence which pieces they recognise and how tightly the immune system controls those T cells.',
    test: 'Does a particular genetic difference act while the immune system develops, inside the pancreas, or both?',
  },
  {
    id: 'M02', title: 'A change in the beta cell', frame: '1,46,244,122', page: 5, finding: 3,
    idea: 'Cells display tiny pieces of proteins on their surface. During inflammation, a beta cell could display more of a familiar piece, making it easier for a T cell to recognise. A viral infection is one possible trigger.',
    test: 'Does that change happen before the first injury? A change seen afterwards could be a response to damage.',
  },
  {
    id: 'M03', title: 'Could a new target appear?', frame: '1,169,244,38', page: 22, finding: 2,
    idea: 'The cell normally uses an RNA message to make insulin. If the message changes inside a living beta cell, the cell might make an unfamiliar fragment. The separate ORIGINS-001 study examines one possible route.',
    test: 'Can we find the altered message in living beta cells, the matching fragment on their surface and T cells that recognise it?',
  },
  {
    id: 'M04', title: 'A change in immune control', frame: '248,46,243,161', page: 19, finding: 4,
    idea: 'The immune system has brakes that limit T-cell activity. If a brake weakens, a T cell might attack even when the beta cell displays the same fragments as before.',
    test: 'Does control weaken before injury in people who develop diabetes without drugs that release those brakes?',
  },
  {
    id: 'M05', title: 'Why beta cells are hit harder', frame: '250,209,241,142', page: 15, finding: 1,
    idea: 'Beta cells make insulin. Their neighbours, alpha cells, make glucagon. The loss of beta cells is much greater. T cells might recognise particular beta-cell fragments, or alpha cells might better withstand injury.',
    test: 'If T cells recognise both cell types equally but more alpha cells survive, resistance to injury becomes a stronger explanation.',
  },
  {
    id: 'M06', title: 'Why the attack might persist', frame: '1,209,247,142', page: 20, finding: 7,
    idea: 'An injured islet can become inflamed. That could change what surviving beta cells display, drawing T cells back into the attack even after the original disturbance has passed.',
    test: 'Do changes in what beta cells display help predict further injury beyond what we already know from immune activity and insulin production?',
  },
  {
    id: 'M07', title: 'Insulin production falls', frame: '1,353,244,97', page: 11, finding: 8,
    idea: 'A beta cell can stop releasing enough insulin while it is still alive. As the attack continues, a person may have fewer beta cells, less insulin from the surviving cells, or both.',
    test: 'How much insulin production can return in the same person? That would help distinguish temporary loss of function from cell death.',
  },
  {
    id: 'M08', title: 'When blood glucose rises', frame: '247,353,244,97', page: 8, finding: 9,
    idea: 'Blood glucose can rise to the level used to diagnose diabetes when the body needs more insulin than the remaining beta cells can supply. People may reach that point at different rates.',
    test: 'Among people losing insulin production at a similar rate, does the amount of insulin they need help explain when diabetes appears?',
  },
];

export const findings = [
  ['Beta cells and their neighbours', 'Four tissue collections showed a much greater loss of beta cells than alpha cells. Across seven preparations of human islets, inflammatory signals increased the surface proteins that display fragments by a larger factor on beta cells. Why alpha cells are relatively spared remains open.'],
  ['Recurring gaps in insulin RNA', 'The separate ORIGINS-001 study found six recurring gaps in copies of insulin RNA in two islet datasets. One control also tested positive. We still need to establish whether the gaps form in living beta cells.'],
  ['Age and the response to viruses', 'Two of four donor collections suggested higher levels of the IFIH1 message in young children’s beta cells. This gene helps cells sense viruses. The result depended on how the data were analysed. We do not know whether the response lasts longer.'],
  ['When a treatment releases the brakes', 'Across 15 cancer trials, safety tables listed serious type 1 diabetes reports for 14 of 6,502 people given an immune checkpoint drug and none of 5,113 on placebo. Eight trials did not list the event. Drug treatment offers a clue about immune control, while the first spontaneous trigger remains unknown.'],
  ['T cells in blood and tissue', 'Two groups of T cells differed in which genes were active. Those differences did not reliably distinguish the clinical groups tested in blood. Small studies of nearby lymph nodes also left the timing uncertain.'],
  ['Before the first autoantibody', 'We found no consistent early signal in the blood samples studied. But the last month before researchers first detected antibodies against the islets was a blind spot. None of the 49 eligible messenger RNA samples from children who developed these antibodies fell in that window.'],
  ['Changes as autoimmunity progresses', 'In the DAISY study, RNA linked to a type of white blood cell called a neutrophil rose more in children who progressed to diabetes. The timing of that change and the mix of cells in blood could affect the result.'],
  ['Measuring insulin loss in the same children', 'Published Finnish study totals imply that at least 14 children had both a measured fall in insulin response and a diabetes diagnosis by the end of follow-up, if the published groups align. The totals cannot date the start of the attack.'],
  ['How much insulin the body needs', 'Genetic analyses linked childhood body size and insulin resistance to type 1 diabetes risk in two of three European datasets after statistical adjustment. These findings leave open whether demand matters before autoimmunity begins or later.'],
  ['What treatment trials can tell us', 'Some immune treatments delayed diagnosis or preserved insulin production at particular visits after autoimmunity began. In four of six prevention trials, the participants already had autoantibodies at enrolment. Those trials cannot tell us what started the response in those people.'],
  ['Where inherited risk might act', 'A genetic signal near TLL1 pointed towards the pancreas. Clues from blood vessels and ducts differed depending on how tissue was sampled. The evidence has yet to tell us which cells carry the effect.'],
] as const;

