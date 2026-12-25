---
id: "OI-RES-002"
date: "2026-12-20"
title: "Could a virus change what the immune system sees?"
indexSummary: "After a day of virus exposure, one human islet sample showed about 3.5 times the control rate of gaps in insulin RNA copies."
paperTitle: "Recurring gaps in insulin RNA copies and their overlap with gaps in ribosomal protein messages in human islet studies of coxsackievirus B3 and B4"
sourceCredit: {"leadIn":"This work stems from Anthropic’s","label":"Claude Conjecture #26","href":"https://conjectures.claude.com/genome-gazing/26","note":"It builds on our first study, OI-RES-001."}
status: "Exploratory preprint"
doi: "10.5281/zenodo.25443645"
summary: "After a day of virus exposure, one human islet sample showed about 3.5 times the control rate of gaps in copies of insulin RNA. A wider search found 20 places where gaps in other messages lined up with those in lung cells. Could a changed insulin message give the immune system a new target?"
tags: ["Type 1 diabetes", "Beta cells", "Viral exposure", "Islet-GAZE"]
artwork: "cover.svg"
pdf: "OI-RES-002.pdf"
shows: "Two studies turned up the same six gaps in insulin copies. In one sample, 79 of 184 groups with insulin gaps also had gaps in the instructions for making parts of ribosomes. In another, 17 of 48 did. Both counts were higher than expected."
limits: "Does the gap already exist in a living beta cell? Does the cell make and display a changed protein fragment? Would an immune cell attack it? The answers could help explain why an infection matters for some people with type 1 diabetes."
---

<link rel="stylesheet" href="/research/islet-gaze-conjecture-26-follow-up/guide.css" />

## 1. A missing line in a recipe

**What could make the immune system turn against a cell that has been making insulin for years?** We followed an idea that started in a very different place, a study of human lung cells.

In [Claude Conjecture #26](https://conjectures.claude.com/genome-gazing/26), Claude and Anthropic scientists asked what happens when a cell switches on a defence against viruses. An enzyme called RNase L acts like scissors. It can cut the cell’s own RNA as well as a virus’s RNA.

Imagine a beta cell in the pancreas making insulin. It uses a working recipe card called RNA. Now imagine two cuts across the card. The middle falls out. Another enzyme, a ligase, might work like sticky tape, joining the two remaining pieces. What would the cell make if it read that shorter recipe?

### What led us here

In [our first OpenIslet preprint, OI-RES-001](https://doi.org/10.5281/zenodo.25407666), we found six different joins in copies of insulin RNA from human islets exposed to coxsackievirus B3. Islets are small clusters of cells that include beta cells.

**We found the same six gaps in a second study.** We then followed a second pattern through samples from both studies and back to the lung cells that inspired the question. We focus on six donors with different kinds of evidence. A seventh contributed a sparser comparison. Appendix A1 explains how we counted them.

<details class="gaze-q"><summary><strong>What is a join?</strong></summary><p>If a recipe reads “mix, stir, bake” and a copy reads “mix, bake”, the missing word is the gap. Where “mix” now meets “bake” is the join.</p></details>

<details class="gaze-q"><summary><strong>Why does the word “copies” matter?</strong></summary><p>Researchers often copy RNA into DNA to read it. A line might be missing from the original card, or the copier might skip a line. Either can leave the same mark on the copy.</p></details>

## 2. The same six gaps turn up again

<p class="level lv1">01　What we observed</p>

**We found all six again in a second study.** This time researchers had exposed human islets to a related virus, coxsackievirus B4. We refer to the two viruses as B3 and B4. We looked for the same missing stretches, with the same letters meeting on either side.

Across both sequencing batches in our [three-pair comparison](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE335464), one exposed sample contained all six. The longest gap, **93 letters**, turned up in all three exposed samples and two of the three controls. So the useful question became how often the gaps appeared.

<figure>
<img src="/research/islet-gaze-conjecture-26-follow-up/insulin.svg" width="1000" height="564" loading="lazy" alt="Six gaps remove 50, 84, 93, 16, 50 and 59 letters. Each starts at one of two positions and ends at one of three positions." />
<figcaption><strong>Figure 1.</strong> Each row shows the same part of the insulin message. The solid blue pieces meet in the copy. Two gaps are 50 letters long, but they skip different stretches. The numbers above the rows mark positions in the reference message.</figcaption>
</figure>

<details class="gaze-q"><summary><strong>Why is the 93-letter gap interesting?</strong></summary><p>It removes the usual instruction to stop making the protein. If a cell reads such a message, it could change what the cell makes or how it disposes of the message. None of our six gaps creates the particular new stop signal at the join described in the lung study.</p></details>

<details class="gaze-q"><summary><strong>Is this a known version of insulin RNA?</strong></summary><p>Our first search found none of the six exact join sequences in the 670,670 human transcripts in GENCODE v50. That is encouraging because a known version in that catalogue would have been a simple explanation. Rare versions can be missing from catalogues, and a copying error could also give us an unfamiliar sequence.</p></details>

## 3. About 3.5 times the rate after one day

<p class="level lv1">01　What we observed</p>

Our main B4 comparison paired the sample with all six gaps with its control. A [second archive](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806) gave us a 48-hour sample and appears to include the same control and 24-hour samples. We counted each once. These four conditions appear to come from one donor.

The researchers divided the sample into tiny droplets. A **barcode** tells us which material was collected together. A shorter tag helps tell messages apart. Together they make a **label** so that reading one copy repeatedly counts just once.

**At 24 hours, we found 128 distinct labels carrying a gap, compared with 39 in the control.** We allowed for how much insulin RNA we could read, because twice as much material gives us twice as many chances to find a gap. The rate was **3.41 to 3.73 times as high** after exposure.

| Sample | Gap labels | Per intact insulin signal | Per total records |
| --- | ---: | ---: | ---: |
| Control | 39 | 1× | 1× |
| Virus at 24 h | 128 | 3.41–3.73× | 3.23× |
| Virus at 48 h | 77 | 11.15–11.30× | 1.95× |
| Inflammatory signals | 25 | 0.39–0.42× | 0.62× |

Both columns compare rates with the control. The range comes from measuring intact insulin on either side of the gaps. The last column counts gaps per million records of any kind, then compares those rates.

### Why we put more weight on the first day

At 48 hours the count fell from 128 to 77, while the amount of intact insulin message per record fell to just 17–18% of the control. Dividing by that much smaller amount makes the ratio jump to about 11. We have no separate 48-hour control.

<details class="gaze-q"><summary><strong>What happened when we compared more similar groups?</strong></summary><p>Cells contain tiny energy-producing structures called mitochondria. A high share of RNA from them can reflect stress or the loss of other RNA. At 48 hours, 59 of 61 gap labels we could link to groups were in groups with a high share. We could not place 16 others. Comparing only groups below 15% mitochondrial RNA, the 24-hour rate stayed 2.86–3.10 times as high as in the control. At 48 hours it was about 0.60 times as high, based on just two labels.</p></details>

<details class="gaze-q"><summary><strong>Could repeated copies explain the 24-hour result?</strong></summary><p>We grouped repeat readings by their technical labels. We also tried requiring an exact match across all 91 letters of a read. That left 118 labels against 37, giving 3.32–3.63 times the control rate. A systematic error made while copying the original RNA could still survive both checks.</p></details>

## 4. Where the 20-fold result fits

<p class="level lv1">01　What we observed</p>

Imagine comparing two whole classes after a cold goes around. Then compare just the pupils with the strongest symptoms with pupils who have none. The second difference can be bigger. It matters who you compare and which messages you count.

| Question | What we counted | Rate ratio |
| --- | --- | ---: |
| Strong viral signal versus none detected in the first study | Gaps across many genes in selected beta cells from four donors | 21.76× |
| Virus versus water after a day in one donor from that study | Gaps across many genes in all the study’s beta cells from those samples | 4.84× |
| Virus versus control after a day in the follow-up | Six insulin gaps across whole islet samples | 3.41–3.73× |
| Stronger versus lower marker levels within the follow-up at 24 h | Six insulin gaps in groups rich in insulin RNA | 14.34–14.45× |

In the [first dataset](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274264), the 21.76-fold comparison came from 20 events in 191,626 molecular tags versus 5 in 1,042,462. That calculation still holds. We used cells with at least 100 tags in the genes being compared. These rates measure gaps in samples. They tell us nothing directly about a person’s chance of diabetes.

**We saw the same direction in the B4 study.** Within the 24-hour sample, the insulin gap rate was about 14 times as high in beta-like groups with a stronger viral marker (at least 10 counts versus fewer than 10). Even below the 15% mitochondrial threshold it was about 13 times as high. At 48 hours the direction reversed, with only 12 groups left in the lower-marker comparison. We cannot infer a steady increase with exposure.

<details class="gaze-q"><summary><strong>Does a 20-fold difference mean 20 times the risk of diabetes?</strong></summary><p>No. We measured how often unusual sequences appeared in research samples. Neither study followed people to see who developed diabetes. The original comparison also relied on small event counts, so the exact size of the difference is uncertain.</p></details>

## 5. A pattern beyond insulin

<p class="level lv1">01　What we observed</p>

If the same process affects many messages, we should see a pattern outside insulin too. We looked at **75 genes** that give cells instructions for making parts of ribosomes, the tiny machines that build proteins.

The letters U and A are part of the RNA alphabet. We looked for UU or UA just before both edges of each gap.

**A day after B4 exposure, gaps with the predicted letters rose to 3.57 times their control rate.** Other gaps in the same genes rose to 1.47 times theirs. We accounted for how much of each gene’s message we could read.

<figure>
<img src="/research/islet-gaze-conjecture-26-follow-up/genes.svg" width="1000" height="538" loading="lazy" alt="At 24 hours, the rate for gaps with the predicted letters was 3.57 times the control rate, versus 1.47 times for other gaps. At 48 hours the figures were 5.95 and 1.42." />
<figcaption><strong>Figure 2.</strong> Gaps with UU or UA before both ends rose more than other gaps. Each colour compares a type of gap with its own control rate. The bars show how much each rate changed. Other gaps were more common overall.</figcaption>
</figure>

**We saw the pattern in a second B4 donor, HPAP059.** The first batch of readings gave 19 gaps vs eight in the control, a 2.47-fold difference per intact reading. Only the second batch showed the 93-letter insulin gap. In the main donor, inflammatory signals alone raised the ribosomal gap rate to 2.43 times the control rate.

<details class="gaze-q"><summary><strong>How much does the counting rule matter?</strong></summary><p>Sometimes the same letters appear on both sides of a gap, so its exact position is ambiguous. The chart uses only clear positions. When we allowed up to two shared letters, the predicted pattern rose 1.67 times at 24 hours and 2.57 times at 48 hours. The size of the increase depends on how we count.</p></details>

## 6. Two patterns in the same droplets

<p class="level lv1">01　What we observed</p>

**Did the same tiny droplets carry both patterns?** We call groups rich in insulin RNA “beta-cell droplets” for short. Think of each as an envelope with a barcode. Some envelopes may contain material from more than one cell. Finding two messages in one envelope is a useful lead.

In the B4 study at 24 hours, 1,326 groups had the hallmarks of insulin-making beta cells. We found 48 groups with an insulin gap and 41 with a gap carrying the predicted letters in a ribosomal protein message. **Seventeen belonged to both sets.**

<figure>
<img src="/research/islet-gaze-conjecture-26-follow-up/overlap.svg" width="1000" height="490" loading="lazy" alt="Of the 48 barcode groups with an insulin gap, 17 also had a ribosomal protein gap with the predicted pattern. The other 31 did not." />
<figcaption><strong>Figure 3.</strong> Each circle represents material with one barcode. Gold rings mark groups with both patterns. A barcode can collect material from more than one cell.</figcaption>
</figure>

We first compared groups with similar amounts of readable RNA from both sets of genes and similar shares of mitochondrial RNA. If the patterns occurred independently in those groups, we would expect **about 2.5 overlaps**. Adding the viral signal raised that to **5.9**. Adding other ribosomal gaps as well raised it to **9.7**. We saw **17**.

Setting aside the 93-letter gap left 14 overlaps among 37 groups. When we also excluded groups carrying the 93-letter gap, 9 of 23 still showed both patterns. In the control, counting all six gaps gave three overlaps against 0.6 expected. Some clustering occurs without exposure.

<details class="gaze-q"><summary><strong>Why does the expected number change?</strong></summary><p>Some groups contain more readable material or more gaps of every kind. That gives us more chances to find both patterns together. Comparing groups that are alike in more ways raises the expected overlap. It could also hide part of a real shared process. We show all three estimates so readers can see how much that choice matters.</p></details>

## 7. A second test of the overlap

<p class="level lv1">01　What we observed</p>

**We went back to the B3 study and read the whole 24-hour sample from donor 4.** The first 12 million records showed just one group with both patterns. The full file held over 640 million records. Would the overlap still stand out?

We found all six insulin gaps. Of 2,172 groups with signs of beta cells, 184 had an insulin gap. **79 of those 184 also showed the second pattern.** Among the 1,988 groups without an insulin gap, 122 showed the second pattern. That is about 43 in every 100 compared with 6 in every 100.

| 24-hour sample | With an insulin gap | With both | Expected | Closer match |
| --- | ---: | ---: | ---: | ---: |
| B4 study | 48 | 17 | 2.5 | 9.7 |
| B3 study | 184 | 79 | 24.1 | 52.6 |

The first estimate accounts for readable messages and mitochondrial RNA. The closer match also accounts for viral signals and whether other ribosomal gaps appeared. Separating types of other gaps changes the B4 expectation from 9.68 to 10.27. **The two patterns appeared together more often than either estimate in both studies.**

### Does it depend on one way of counting?

Using only cells the B3 researchers had labelled as beta cells gave 45 overlaps among 109 groups, compared with about 13 expected under the first comparison. Setting aside the early records and groups already positive for either pattern still gave 62 overlaps against about 19 expected.

**We then checked the first three B3 donors.** In samples processed together within each donor, we found 12 insulin gap labels after exposure and none in controls. Ten came from one donor, two from another. In a separate count, just four beta-cell droplets showed a gap. One also carried the second pattern. Appendix A1 explains what we can learn from those small numbers.

<details class="gaze-q"><summary><strong>Did every kind of gap cluster like this?</strong></summary><p>No. Matching on coverage and mitochondrial share, four comparison gaps in insulin gave 105 overlaps against about 115 expected in the B3 sample. Other kinds of ribosomal gaps did cluster with the six. The next question was which letters appeared at their edges.</p></details>

## 8. Twenty places where the gaps line up

<p class="level lv1">01　What we observed</p>

**Could a photocopier explain a missing line if we can also see it on an original page?** To find out, we compared copies from islets with RNA read directly in lung cells. We found 20 matching gap positions in messages other than insulin.

In a [study of lung-derived cells](https://pmc.ncbi.nlm.nih.gov/articles/PMC13182608/), researchers switched on an antiviral defence without infecting the cells. The preparation used a DNA helper copy, but the machine read the RNA strand. A skip confined to the copier cannot explain a gap on that strand.

### What happened when the defence switched on?

| Gap pattern in lung-cell RNA | Defence on | Control | Rate ratio |
| --- | ---: | ---: | ---: |
| UU or UA at both ends | 83 | 3 | 44.73× |
| UU or UA at one end, UG or UC at the other | 62 | 11 | 9.11× |

The rates allow for the number of intact readings from the genes studied. Both rates rose in all six file pairs. Some share source material. Of the 20 positions shared with islets, seven appeared only in virus-exposed islets, 12 also appeared in comparison samples, and one appeared only with inflammatory signals in islets.

**Seven of the 20 turned up in lung samples enriched for ribosomes.** That brings us closer to the machinery that reads recipes. A ribosome can also get stuck, or have been there before the cut. We still need evidence that it read across the join.

<details class="gaze-q"><summary><strong>Does this settle the copying question for insulin?</strong></summary><p>No. The matching positions belong to other genes. We need to see the gap on the insulin message itself in exposed human islets, and to know whether the ends joined inside a living cell.</p></details>

## 9. Why the letters at the edges matter

<p class="level lv2">02　Strongly supported</p>

**The position of a gap carries information.** If copies simply lost random lines, we would expect many kinds of gaps to rise together. Instead, particular pairs of letters stood out.

In the B4 study we looked more closely at the gaps we had grouped together as “other” in Figure 2. Some had UU or UA at one end, and UG or UC at the other. At 24 hours they appeared in 25 of the 29 groups where an insulin gap and another kind of ribosomal gap appeared together.

| Letters before the two ends | Control | 24 h | 48 h |
| --- | ---: | ---: | ---: |
| UU or UA on both sides | 18 | 62 | 79 |
| UU or UA paired with UG or UC | 47 | 136 | 139 |
| UG or UC on both sides | 3 | 3 | 3 |
| At least one pair starts with another letter | 232 | 254 | 147 |

These are counts of tagged gaps across the 75 genes. After allowing for how much we could read from each gene, the second row rose about threefold at 24 hours and fourfold at 48 hours. The last row changed much less overall, although it also rose within beta-like groups.

### Even one letter made a difference

At seven places in insulin RNA, we compared copies that ended at neighbouring positions. At 24 hours the balance shifted towards the position just after UA at all seven sites in groups with a stronger viral signal. The shift also appeared in groups with lower mitochondrial RNA.

The second row also stood out in the lung study. If both kinds of gap come from one response, treating one as background noise could hide part of the signal. Allowing for the remaining gaps instead gave about 48 expected overlaps against 79 in B3, and seven against 17 in B4. Both ways of asking the question matter.

<details class="gaze-q"><summary><strong>Was it always the same enzyme?</strong></summary><p>The marks alone cannot tell us. In a comparison with a substance that mimics part of a virus, the balance shifted the other way at four sites taken together. More than one process could leave different ends for the copier to encounter.</p></details>

## 10. How far does the evidence take us?

<p class="level lv2">02　Strongly supported</p>

**The strongest conclusion is that the gaps recur in copies and follow a wider pattern.** We have more reason to investigate a shared antiviral response. We still have two serious explanations for how the insulin joins appear.

### A shorter card or a skipped line?

In one explanation the cell cuts and rejoins the card before anyone reads it. In the other the cuts are real, but the copier jumps from one broken piece to another. More broken pieces could mean more chances for the copier to jump. That is how even a copying effect could rise after exposure.

Another check examined RNA copies across 21 runs ([GSE102371](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE102371), [GSE228267](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE228267), [GSE121863](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE121863), 350 million reported reads). None of the nine insulin joins, including the three in Section 14, passed the strict check. A shorter sequence match flagged 18 uncertain cases in controls. At one insulin position, samples from people with type 1 diabetes had just 419 intact reads against 285,129 in controls. Rare gaps would be easy to miss in the first group. Copying errors specific to some samples remain possible.

### Could the result come from damaged cells?

Some of the pattern is visible after one day even in groups with a lower share of mitochondrial RNA. That makes severe damage alone a less complete explanation. At 48 hours the result depends much more on which groups we include. The viral signal and mitochondrial counts often rose together, but neither tells us whether a cell was alive.

### What about the two keys?

Think of a system with two keys. The cell needs working alarm machinery, including proteins called OAS. A suitable double strand of RNA can then [set off that machinery](https://pmc.ncbi.nlm.nih.gov/articles/PMC13182608/), helping activate RNase L. An enterovirus can supply that signal. Other sources can too.

An artificial alarm signal called Poly(I:C) gives us a comparison. In samples from B3 donor 4 we saw 208 insulin gap labels after virus exposure and three with the artificial signal. Allowing for how much we could read gave a 20.39-fold difference. **The artificial alarm alone did not reproduce the pattern here.** This comparison differs from the 21.76-fold result in Section 4.

<details class="gaze-q"><summary><strong>Did the direct insulin search find anything?</strong></summary><p>We found two known insulin variants in a lab-grown beta-cell line. None of the six gaps gave a convincing match in 30,713 usable reads. Those samples lacked the same virus exposure. Our strict computer check recovered only 284 of 2,400 simulated examples of the 93-letter gap. A rare real gap would be easy to miss.</p></details>

## 11. Why this matters for type 1 diabetes

<p class="level lv3">03　What it could mean</p>

**What if an antiviral defence briefly changed the way an insulin-making cell looked to the immune system?** That is the possibility this work opens up. It gives us a specific change to look for during an illness, before we try to explain what might happen years later.

In [type 1 diabetes](https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/type-1-diabetes) (T1D), the immune system attacks insulin-making beta cells. One puzzle is why so many people encounter common viruses while only some go on to develop diabetes.

### From the recipe to the billboard

Imagine the shorter recipe really is inside a beta cell. If the cell follows it, it might make an unusual protein. Cells routinely put small pieces of proteins on their surface using molecules called HLA class I. Think of this as a billboard that passing immune cells can read.

A changed piece on that billboard might catch the attention of a T cell, a type of immune cell. In someone already prone to autoimmunity it might help start or intensify an attack. It could also pass unnoticed. Even a short-lived reaction would leave another question open. Why would an attack continue after the virus had gone?

### Why a person’s own biology could matter

One predicted fragment, QPFQHLLPL, shares its last six building blocks with a piece of INS-DRiP, a [known insulin-related target of human T cells](https://pmc.ncbi.nlm.nih.gov/articles/PMC8521679/). Another shares eight of nine with a piece of ordinary insulin. This gives a concrete question to ask. Could an immune cell that recognises one piece also recognise the other? A resemblance on paper cannot answer it.

<details class="gaze-q"><summary><strong>Would a real RNA gap prove that a virus causes diabetes?</strong></summary><p>No. A cell might discard the message. It might make a protein without displaying any unusual pieces, or display a piece the immune system ignores. Each step gives us a separate question we can answer.</p></details>

## 12. What studies in people tell us

<p class="level lv3">03　What it could mean</p>

The insulin gap is one possible link in a much longer chain. These studies tell us where the links might fit.

### Before diagnosis

The [TEDDY study](https://pmc.ncbi.nlm.nih.gov/articles/PMC6898786/) followed children at increased genetic risk. Repeated signs of enterovirus B in stool, including evidence of the same strain for more than 30 days, were linked to higher odds of developing persistent islet autoantibodies. These are signs that the immune system has begun to react to islet cells. The study did not establish a link with clinical diabetes or show that the virus was in the pancreas.

### Inside the pancreas

Among [nine donors with multiple islet autoantibodies](https://link.springer.com/article/10.1007/s00125-025-06384-9) who had no clinical diabetes, five had some islets with unusually high amounts of HLA class I. This suggests the billboard can change early. We do not know which pieces those cells displayed.

A [separate study of individual islets](https://link.springer.com/article/10.1007/s00125-026-06934-9) linked local immune cells with machinery for displaying protein pieces. Our comparison of three OAS proteins alongside ADAR1 (gene name ADAR) had usable joint measurements from just one donor. It cannot establish a common pattern across people.

### Could the alarm vary between people?

In a [lab model of beta cells](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE318038), cells carrying different versions of the virus sensor gene IFIH1 showed different levels of OAS messages even in controls. For 946T versus E627* in one batch, the 24-hour control means were 5.38 times as high for OAS1 and 11.19 times as high for OAS3. The ratios fell to 3.54 and 7.28 at 48 hours. They cannot predict a child’s response.

### After diagnosis

In a [randomised trial of 96 young people](https://www.nature.com/articles/s41591-023-02576-1), those given two antivirals, pleconaril and ribavirin, had a higher average C-peptide response after a meal at one year. C-peptide tells us how much insulin the body still makes. At [two and three years](https://pubmed.ncbi.nlm.nih.gov/39804800/) the differences were no longer clear.

**These are different people in different studies.** None followed the proposed sequence from an insulin RNA gap to an immune attack.

## 13. What could change if this holds up?

<p class="level lv3">03　What it could mean</p>

**The biggest hope is to keep a person’s own beta cells working, or help replacement cells keep working for years.** Even if a lab finds the altered message, we would still need to show that the immune system attacks because of it, and that interrupting that attack helps people.

### Before beta cells are lost

If an enterovirus starts this chain in some people, a [vaccine against that virus](https://link.springer.com/article/10.1007/s00125-024-06092-w) might prevent the trigger. An antiviral might shorten the infection. The hope would be to stop an attack before many cells are lost. A vaccine study has measured responses to the virus. Whether this prevents diabetes remains open.

What if the infection has already passed? If we knew exactly which insulin fragment drew the attack, an [immune tolerance treatment](https://www.frontiersin.org/journals/immunology/articles/10.3389/fimmu.2023.1206874/full) could aim to teach the immune system to leave that fragment alone. An “inverse vaccine” or engineered regulatory T cells, the immune system’s brakes, are two ideas. The goal would be to protect beta cells while keeping the ability to fight infections.

### After a transplant

A transplant faces two dangers. The body can reject foreign tissue, and [the original autoimmune attack can return](https://pubmed.ncbi.nlm.nih.gov/26547222/). Could a common infection make replacement cells display the same target all over again?

Islet-1 aims to replace beta cells without lifelong anti-rejection drugs. Could a different spelling of the insulin recipe preserve the protein and reduce gaps? Could cells display fewer targets to attacking T cells on their HLA “billboards” and still warn of infection? Could a naturally less sensitive virus sensor soften the alarm? Researchers would need to preserve antiviral defences, including the cell’s RNA cutting and repair systems. Blocking one route cannot guarantee graft survival.

<details class="gaze-q"><summary><strong>Does this change care or the Islet-1 outlook today?</strong></summary><p>No. This work changes neither clinical care nor the published pre-lab Islet-1 estimates. It cannot tell a family why someone developed diabetes.</p></details>

### Open for humanity

We want families and researchers everywhere to benefit. We use [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) for our original work on 29 joins, 1,927 predicted fragments and two alternative spellings of the insulin recipe so others can check and build on it freely. Appendix A4 explains what that covers and why no one can promise that future inventions will be patent-free.

## 14. Can we find the protein?

<p class="level lv4">04　What still needs proof</p>

**We can predict what a shorter recipe might make.** Finding that piece on a beta cell would take us much further.

We found three more insulin gaps ending at position 367. One removes 69 letters from position 298 up to 367. Cells read instructions in groups of three. Losing exactly 23 groups keeps the rest in step. If the cell reads this version, it could make a precursor 87 building blocks long instead of 110. We call this join [298,367).

Counting all three together in a subset of donor 4’s records, we found 65 labels after exposure and four with water. The rate was 5.87 times as high after adjusting for readable insulin. In 28 beta-cell droplets, a gap ending at 367 appeared alongside one of the first six. We expected about two to three after matching RNA depth and mitochondrial share, or about 11 after also matching viral signals.

### Looking for the pieces

Our first paper listed 16 possible protein fragments. Six crossed a join. An earlier search of [573,972 instrument scans](https://www.nature.com/articles/s41467-025-55908-9) recovered 78 of 82 reference observations of ordinary insulin fragments but no convincing match for the six. These cells had not been exposed to the viruses studied here.

**We found ordinary insulin pieces. None of the predicted altered pieces passed our stricter check.** We searched five [instrument files](https://www.ebi.ac.uk/pride/archive/projects/PXD042711) from three preparations of a human beta-cell line exposed to related viruses. We checked 306 predictions across insulin and other proteins.

Three weaker matches pointed to one ribosomal protein in a single preparation. None showed a piece crossing the join. It is like recognising words on one side of a torn page without seeing where the two sides meet.

A separate search tested 3,944 possibilities in the same five files. Again, no altered fragment passed the strict test.

<details class="gaze-q"><summary><strong>How easy is it to miss a real protein piece?</strong></summary><p>A protein could be rare, break down quickly or never reach the surface. Finding ordinary insulin helps check the search. It does not give us the chance of detecting a much rarer changed piece. We cannot assign a reliable percentage to that chance.</p></details>

## 15. Four questions that could settle it

<p class="level lv4">04　What still needs proof</p>

### 1. Is the line missing on the original card?

Do the same joins appear on the insulin RNA strand itself in virus-exposed human islets? Seeing a join there would count against an error confined to the copy. We would still need evidence that the join was already present inside the living cell.

### 2. How often does this happen?

Do groups of islets from more independent donors show the same difference from their own controls? Reading the same sample more deeply answers a useful question about that sample. It cannot tell us how often a response occurs across people.

### 3. Does the cell display an altered piece?

Can researchers independently identify a predicted piece of protein on the surface of a beta cell and distinguish it from ordinary human proteins? A piece spanning the new join would help connect the displayed protein to the changed recipe.

### 4. Does the immune system respond?

Do T cells from people with type 1 diabetes recognise such a piece, and does that happen more often than in people without the disease? Even then, we would need to find out whether that response came before the damage or followed it.

**We welcome collaborators who can address these questions.** We now have a precise place to start. We know which lines go missing in copies of the insulin recipe, and we know where to look for the same change on the card the cell used.

## 16. Methods and sample accounting

### Which samples count?

Our main B4 analysis examined 712,518,064 sequencing records from five runs across four sample preparations. The control, 24-hour and 48-hour runs are in [GSE247806](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806). Two runs from the inflammatory treatment in [GSE335464](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE335464) form the fourth sample. The two archives contain overlapping material. We counted shared samples once. The main comparisons appear to come from one donor.

In the wider three-pair search, one pair supplied 155 of 163 distinct labels with an exact 91-letter match. The other pairs together gave six exposed and two comparison labels. This concentration limits how far we can generalise.

### What did we count?

On insulin reference ENST00000381330.5, positions start at zero. Each gap runs from the first missing letter up to, but excluding, the first retained letter. We required 20 matching letters on either side with quality scores of at least 20. We grouped repeats by the first 16 barcode letters and a 12-letter molecular tag. For intact coverage we counted labels spanning positions 298 and 332 on one side, or 348, 382 and 391 on the other, summing each position once.

We classed groups as beta-like if they had at least 500 insulin counts and more insulin counts than either glucagon or somatostatin. We split the study marker at 10 counts for the within-sample comparison. For ribosomal protein genes we counted coding gaps of at least 15 letters and adjusted for readable material gene by gene.

### A separate 24-hour comparison

For the [B3 study](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274264) we analysed all 640,008,780 records of SRR30167874. We used the 150-letter read for insulin and two overlapping 91-letter windows for the ribosomal panel, merging repeated sightings. We applied the same beta-like rule across studies and checked the published beta-cell annotation separately.

The unit of overlap was a barcode with at least one qualifying label of each kind. We matched by coverage of insulin and ribosomal protein messages and mitochondrial share. Within each group of comparable barcodes, independently placing A insulin positives and B ribosomal positives among N barcodes gives an expected overlap of A × B / N. We summed across groups. The comparisons describe technical clustering inside samples. They are exploratory, with no correction for the many related comparisons.

## 17. Checks on alternative explanations

### Which letter was on the copy?

Across four B4 study conditions, 252 labels matched all 91 letters of a read across a join. The counts were 37 in controls, 118 at 24 hours, 74 at 48 hours and 23 with inflammatory signals. We could read position 400 on 181 of them, including examples of every join. All 181 carried C. Requiring another five readable bases retained 166. This identifies a letter on those copies, without determining anyone’s inherited DNA.

### Could another gene look the same?

For three RPL17 joins, 21 of 39 short reads reached a letter that distinguishes the parent gene from two close relatives. All 21 favoured the parent. The remaining 18 did not settle the assignment. Two long lung-cell reads carrying the 80-letter gap also favoured the parent at this position.

### Did the gaps create extra stop signals?

Across 75 ribosomal protein genes and six comparison genes, we counted each distinct coding gap once across both B4 exposure times. Of 87 gaps with the two-end pattern, 13 made a new stop at the join. The corresponding count for other gaps was 28 of 526. Some pairs of letters are naturally much more likely to spell a stop sign.

Across all four conditions we counted 17 such stops among 105 sites with the pattern. Matching possible gaps by gene, letters, reading position and length range gave an expectation of 16.8. Few sites offered alternatives under such close matching. This comparison counts possible words in RNA. [Conjecture #26](https://conjectures.claude.com/genome-gazing/26) also looked for signs that the cell’s protein-making machinery actually paused there. We did not measure that in islets. In the expanded lung comparison, ten of 88 sites produced possible stops against 9.02 expected from their letters alone (upper p = 0.334).

### How much did the overlap depend on matching?

Matching on the count of other ribosomal gaps gave 25 vs 14 positives in 101 B3 pairs and 7 vs 0 in 20 B4 pairs. Of 79 shared B3 groups, 54 lacked a close match. In a later pooled analysis, 26 pairs had the ribosomal pattern on the insulin-gap side alone, eight on the other side alone (two-sided sign test p = 0.00294). This exploratory calculation combines different donors and studies.

### Which gaps account for the difference?

With the closer match in Table 3, groups carrying the 93-letter gap plus another accounted for 83% of the excess in B3. In B4, groups without that gap accounted for 70%. Removing all carriers of that gap from the B3 reference changed the expectation for the remaining ten overlaps from 9.90 to 6.82.

## 18. Data sources and scope

### What changed in the direct RNA search?

The [expanded lung analysis](https://www.ebi.ac.uk/ena/browser/view/PRJNA1269731) sampled 3,283,765 reads across 12 runs, including eight ribosome fractions from cells lacking XRN1. It broadened a smaller search that found two positions. We changed the search depth, gap families and matching rules. The counts overlap and their difference cannot measure biological growth.

The broad search allowed one local mismatch. The 83 vs 3 gap calls in Section 8 compare with 142,493 vs 230,391 intact panel readings. Requiring 20 perfect letters on both sides gave 57 vs two. Per total reads, the two broad ratios were 23.55× and 4.80×. We saw 23 vs 1 first-pattern calls in single-ribosome samples and 6 vs 2 with multiple ribosomes. This last ratio falls from 9.09× per intact reading to 2.71× per total read.

The [direct beta-cell data](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE167223) concern different conditions. Four other partial searches across 43,889,954 records found none of the six insulin joins with limited readable insulin. [GSE247805](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247805) measures macrophages. [GSE318038](https://pmc.ncbi.nlm.nih.gov/articles/PMC13602225/) uses fixed probes that cannot reveal these joins.

### Protein evidence

We checked 165,702 of 167,758 scans from [five files](https://doi.org/10.1126/sciadv.adl1122). Of 306 predicted sequences, 280 had a candidate with a compatible starting mass. None of 1,265 comparisons passed the strict five-parts-per-million filter. Ordinary insulin passed in 26 of 188 comparisons. The wider reference set gave 242 of 397 assignments (60.96%). Missing or zero mass metadata in 80.46% of scans is a separate measure.

One file shared 14 of 16 checks with its proposed reference list. No assignment linked confidently at scan level. The different charge ranges suggest another recording. The source remains open. Two of three weak RPL17 matches fit alternative chemical signals closely. We excluded all three.

### Check the numbers

<a class="gaze-data" href="/research/islet-gaze-conjecture-26-follow-up/OI-RES-002-data.zip" download>Download the tables and reading guide (ZIP)</a>

The tables include aggregate counts and a prediction index. This is an exploratory analysis without peer review.

[Original study and film](/research/islet-gaze-conjecture-26#explainer) · [First paper on Zenodo](https://doi.org/10.5281/zenodo.25407666) · [Anthropic’s Claude Conjecture #26](https://conjectures.claude.com/genome-gazing/26)

## Appendix A1–A2. Sample checks

**Seven donor labels appear in the B3 and B4 studies.** Six feature in our account. Four belong to the B3 study, two supply different kinds of B4 evidence, and a seventh (ICRH134) contributes a sparse comparison. Counting the same material twice would overstate the evidence.

### A1 · Insulin gaps in samples processed together

| B3 donor | Virus | Water | Artificial alarm |
| --- | ---: | ---: | ---: |
| 1 | 10 | 0 | 1 |
| 2 | 2 | 0 | 3 |
| 3 | 0 | 0 | 0 |
| Total gap labels | 12 | 0 | 4 |

Within each donor, the samples shared a sequencing run. This reduces one source of technical variation. There were 193,562 readable opportunities in exposed material and 318,523 in water. The one-sided probability under a common label rate was 0.0000085 pooled, or 0.0000914 with donor totals fixed. Only two donors favoured exposure and one tied (one-sided sign test p = 0.25). More labels cannot substitute for more donors.

Subtracting donor 4 from the pooled counts gives four positive beta-cell droplets among 223 vs none among 351. The 208 vs three comparison in Section 10 instead uses subsamples of 75 million vs 25 million record pairs in donor 4. It reuses the exposed run from Section 7. In the first sequencing lane for B4 donor HPAP059, 19 vs eight ribosomal labels correspond to 5.26 vs 5.47 million intact labels. The sole exposed 93-letter match was in lane two.

### A2 · Matching positions between islets and lung cells

Of the 20 shared positions, 12 carried the first pattern and eight the second. Seventeen had a lung read matching 20 letters on each side. Fifteen had just one supporting lung read. In a coding subset, 11 of 42 first-pattern sites matched. Holding gene and gap length fixed gave p = 0.000772. Also matching repeated letters at the edges raised it to 0.059. For eight of 37 second-pattern sites with exact shorter flanks, this last comparison gave p = 0.0000372.

These are exploratory model comparisons. Removing RPL17 still left 24 of 24 positive lung ribosomal genes represented in the islet set. Genes vary in how often we can read them.

## Appendix A3–A4. Open research

### A3 · From a sequence to an immune response

We indexed nine insulin joins and 20 other positions. Of the 29, 25 contributed the 2,381 predictions. These represent 1,927 distinct fragments. Of these, 1,342 cross a join in at least one prediction. That includes 36 that also appear without crossing a join. We count each fragment once. None is confirmed here as an altered protein product.

| Comparison | What matched | What is unknown |
| --- | --- | --- |
| INS-DRiP | Last six of nine letters | Recognition by the same T cell |
| Insulin A2–10 | Eight of nine letters | Display of the changed piece |
| Insulin A12–20 | Five letters in a row | Whether they face the same way |

The [first comparison](https://pubmed.ncbi.nlm.nih.gov/28263308/) involves an unusual insulin product. The third shifts position in longer fragments. The search reported no exact immune database hit for 17 candidates and no close viral match in 103 coxsackie B proteins. These checks cannot establish novelty or rule out cross-reaction. [Family genetics tables](https://pmc.ncbi.nlm.nih.gov/articles/PMC2963558/) count gene copies. They do not measure how many people would respond.

### A4 · Open for humanity

We dedicate the original work we control under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/legalcode.en), to the extent permitted by law. These four ideas remain untested.

<p class="scope-tag">[PROPHETIC / NON-EXPERIMENTALLY VALIDATED PRIOR-ART DISCLOSURE]</p>

**Genetic spelling.** V1 and V2 predict the same insulin sequence. Single or combined changes, non-coding regions and other beta-cell or ribosomal messages remain questions. Resistance is unproven.

<p class="scope-tag">[PROPHETIC / NON-EXPERIMENTALLY VALIDATED PRIOR-ART DISCLOSURE]</p>

**Fragments.** The wider 8–30 range, analogues, chemical changes, combinations and hybrid fragments go beyond the indexed predictions. Recognition is unknown.

<p class="scope-tag">[PROPHETIC / NON-EXPERIMENTALLY VALIDATED PRIOR-ART DISCLOSURE]</p>

**Replacement cells.** Cell source, delivery, immune visibility and physical barriers raise different safety questions. No graft protection was demonstrated.

<p class="scope-tag">[PROPHETIC / NON-EXPERIMENTALLY VALIDATED PRIOR-ART DISCLOSURE]</p>

**Measurement.** RNA, protein, antibody and T-cell tests address different questions, including the predicted 87-amino-acid product. No diagnostic is validated.

No legal advice or freedom-to-operate opinion. CC0 leaves patent rights intact. These ideas cannot guarantee that future patents are excluded.

<a class="scope-download" href="/research/islet-gaze-conjecture-26-follow-up/OI-RES-002-disclosure.pdf" download>Read the defensive disclosure (PDF)</a>
