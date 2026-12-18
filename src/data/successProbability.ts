// The "realistic chance of working" estimates shown on the Blueprint page, read from success-probability.json.
// They are the blueprint team's own computational estimates, not lab measurements. To change one, edit its percentage in the JSON file
// and set lastUpdated: the combined figures work themselves out. A bad value stops the build with a message instead of reaching the page.
import data from './success-probability.json';

export type OddsKind = 'shown' | 'partial' | 'unknown';

export interface OddsGate {
  id: string;
  /** 1 to 4, the order of the hurdles. */
  number: number;
  title: string;
  /** The estimate for Design A on its own, as a percentage from 0 to 100. */
  singleArmPct: number;
  /** The estimate for Design B on its own, as a percentage from 0 to 100. */
  designBPct: number;
  /** The estimate for Design X on its own, as a percentage from 0 to 100. */
  designXPct: number;
  /** The modeled estimate for staged Mode-B Design Y-FullStack v2 @ Route 3P on its own (W_U3). */
  designYPct: number;
  /** The modeled estimate for staged Mode-B autologous D1b-Auto-C v2 @ Route 3P on its own (W_U3, screened p1 = 62%). */
  designD1Pct: number;
  /** The modeled estimate for staged Wave-6 Arm Z-EnSC (ISLET1_ARM_Z_ENSC_V090) @ Route 3P baseline before Foundry v2.0 / Route 4. */
  designZPct: number;
  /** The conditional surviving-portfolio estimate when three designs are tested side by side. */
  threeArmPct: number;
  badge: string;
  badgeKind: OddsKind;
  plain: string;
  evidence: string;
  /** A PubMed ID, or an empty string when the evidence is the blueprint's own model. */
  pmid: string;
  /** Optional follow-up PubMed ID on the same recipient/cohort (empty string when absent). */
  followUpPmid: string;
  /** What comes next for this hurdle. Empty when nothing more is needed. */
  next: string;
}

export interface PortfolioScenarios {
  /** Exact 2^12 two-route portfolio figure when Designs A and X share one CaO2+catalase pouch route (locked products). */
  sharedAxLockedPct: number;
  /** Exact 2^12 two-route portfolio figure under Stage-0 cell-line x pouch compatibility (modular). */
  sharedAxModularPct: number;
  /** Exact 2^12 legacy three-slot locked figure matching 88% x 87% x 86% x 80%. */
  legacyThreeSlotLockedPct: number;
  /** Exact 2^12 legacy three-slot modular figure. */
  legacyThreeSlotModularPct: number;
  /** Exact 2^12 common-shock ceiling across all hurdles. */
  commonShockCeilingPct: number;
  /** Exact 2^20 five-arm staged portfolio locked figure (W_U3: A, B, X + Design Y-FullStack v2 @ Route 3P + autologous D1b-Auto-C v2 @ Route 3P, zero H3 lift, p1 = 0.62, registered routes). */
  fiveArmStagedLockedPct: number;
  /** Exact 2^20 five-arm staged portfolio registered-route modular figure (W_U3, K = 100). */
  fiveArmStagedModularPct: number;
  /** Exact 2^20 five-arm staged portfolio composite common-shock ceiling (W_U3). */
  fiveArmStagedCeilingPct: number;
  /** Exact 2^20 five-arm staged portfolio nested H2/H3 upside locked figure (W_U11, registered routes). */
  fiveArmNestedLockedPct: number;
  /** Exact 2^20 five-arm staged portfolio nested H2/H3 upside registered-route modular figure (W_U11, K = 100). */
  fiveArmNestedModularPct: number;
  /** Exact 2^20 Wave-5 100% zero-drug stack with Islet-SHIELD Comp 1 + SORT/GUARD + Mode-B CD64t/IL1RN (L3A_STACK_STRICT_100PCT_ZERO_DRUG, phi = 0.25) locked figure. */
  wave5Comp1ZeroDrugLockedPct: number;
  /** Exact 2^20 Wave-5 100% zero-drug Comp-1 stack modular figure (K = 100, phi = 0.25). */
  wave5Comp1ZeroDrugModularPct: number;
  /** Exact 2^20 Wave-5 full 100% zero-drug staged stack with 2-component Islet-SHIELD cocktail + SORT/GUARD + Mode-B CD64t/IL1RN + 65 um bilayer (L3B_STACK_STRICT_100PCT_ZERO_DRUG, phi = 0.25) locked figure. */
  wave5ZeroDrugLockedPct: number;
  /** Exact 2^20 Wave-5 full 100% zero-drug staged stack modular figure (K = 100, phi = 0.25). */
  wave5ZeroDrugModularPct: number;
  /** Exact 2^20 Wave-5 full 100% zero-drug staged stack composite common-shock ceiling (phi = 0.25). */
  wave5ZeroDrugCeilingPct: number;
  /** Exact 2^20 Wave-5 staged stack plus optional Track-B 0.5 mg/kg ATG reset on B/X/Y/D (Design A drug-free; L3A_STRICT_ZERODRUG_PLUS_RESET_OMEGA_0P60, phi = 0.25) locked figure. */
  wave5WithResetLockedPct: number;
  /** Exact 2^20 Wave-5 staged stack plus optional Track-B reset modular figure (K = 100, phi = 0.25). */
  wave5WithResetModularPct: number;
  /** Exact 2^20 Wave-5 staged stack plus optional Track-B reset composite ceiling (phi = 0.25). */
  wave5WithResetCeilingPct: number;
  /** Exact 2^24 Wave-6 5-arm conservative zero-drug stack (no InvVax) locked figure. */
  wave6FiveArmConsLockedPct: number;
  /** Exact 2^24 Wave-6 5-arm conservative zero-drug stack (no InvVax) modular figure. */
  wave6FiveArmConsModularPct: number;
  /** Exact 2^24 Wave-6 5-arm central zero-drug stack (H1 88% locked) locked figure. */
  wave6FiveArmCentralLockedPct: number;
  /** Exact 2^24 Wave-6 5-arm central zero-drug stack (H1 88% locked) modular figure. */
  wave6FiveArmCentralModularPct: number;
  /** Exact 2^24 Wave-6 5-arm central zero-drug stack composite ceiling. */
  wave6FiveArmCentralCeilingPct: number;
  /** Exact 2^24 Wave-6 6-arm (+Arm Z-EnSC) conservative zero-drug stack (no InvVax) locked figure. */
  wave6SixArmConsLockedPct: number;
  /** Exact 2^24 Wave-6 6-arm (+Arm Z-EnSC) conservative zero-drug stack (no InvVax) modular figure. */
  wave6SixArmConsModularPct: number;
  /** Exact 2^24 Wave-6 6-arm (+Arm Z-EnSC) central zero-drug stack (H1 88% locked) locked figure. */
  wave6SixArmCentralLockedPct: number;
  /** Exact 2^24 Wave-6 6-arm (+Arm Z-EnSC) central zero-drug stack (H1 88% locked) modular figure. */
  wave6SixArmCentralModularPct: number;
  /** Exact 2^24 Wave-6 6-arm (+Arm Z-EnSC) central zero-drug stack composite ceiling. */
  wave6SixArmCentralCeilingPct: number;
  /** Strassen H1..3 x H4 sharp lower bound for Wave-6 6-arm central modular. */
  wave6SixArmCentralStrassenLowPct: number;
  /** Strassen H1..3 x H4 sharp upper bound for Wave-6 6-arm central modular. */
  wave6SixArmCentralStrassenHighPct: number;
  /** Exact 24-state Stage-0 outcome-weighted scenario average (central priors) locked figure. */
  wave6ScenarioAvg24CentralLockedPct: number;
  /** Exact 24-state Stage-0 outcome-weighted scenario average (central priors) modular figure. */
  wave6ScenarioAvg24CentralModularPct: number;
  /** Arbitrary package-dependence LP lower bound for 24-state central average. */
  wave6ScenarioAvg24CentralLpLowPct: number;
  /** Arbitrary package-dependence LP upper bound for 24-state central average. */
  wave6ScenarioAvg24CentralLpHighPct: number;
  /** Wave-7 standalone IIP-0062 (Gate 40 pirfenidone) 6-arm central modular figure. */
  wave7StandalonePirfenidoneModularPct: number;
  /** Wave-7 standalone IIP-0063 (Gate 41 deucravacitinib TYK2) 6-arm central modular figure. */
  wave7StandaloneDeucravacitinibModularPct: number;
  /** Wave-7 standalone IIP-0064 (Gate 42 GY-032 Channel-c) 6-arm central modular figure. */
  wave7StandaloneChannelCModularPct: number;
  /** Wave-7 combined exposure-specific 2^24 6-arm central locked figure (Design A frozen). */
  wave7SixArmCentralLockedPct: number;
  /** Wave-7 combined exposure-specific 2^24 6-arm central modular figure (Design A frozen, omega_H4 = 0.50). */
  wave7SixArmCentralModularPct: number;
  /** Wave-7 combined exposure-specific 2^24 6-arm central composite ceiling. */
  wave7SixArmCentralCeilingPct: number;
  /** Wave-7 combined 6-arm ceiling-lift band lower bound. */
  wave7SixArmCeilLiftLowPct: number;
  /** Wave-7 combined 6-arm ceiling-lift band upper bound. */
  wave7SixArmCeilLiftHighPct: number;
  /** Wave-7 combined 6-arm central modular holding H2 ceiling fixed (zero-H2-ceiling-lift sensitivity). */
  wave7SixArmZeroH2LiftModularPct: number;
  /** Wave-7 combined 6-arm fixed-ceiling sensitivity lower bound. */
  wave7SixArmFixedCeilLowPct: number;
  /** Wave-7 combined 6-arm fixed-ceiling sensitivity upper bound. */
  wave7SixArmFixedCeilHighPct: number;
  /** Wave-7 exact 192-state pre-wet-lab scenario average (central priors) modular figure. */
  wave7ScenarioAvg192CentralModularPct: number;
  /** Wave-7 Foundry-conditional 192-state scenario average lower bound. */
  wave7ScenarioAvg192FoundryCondLowPct: number;
  /** Wave-7 Foundry-conditional 192-state scenario average upper bound. */
  wave7ScenarioAvg192FoundryCondHighPct: number;
  /** Mega-Wave Booking A flat staged modular headline (held at 73.52%, +0.00 pp pre-lab). */
  megaWaveBookingAHeadlineModularPct: number;
  /** Mega-Wave Booking A flat staged locked figure (72.42%). */
  megaWaveBookingAHeadlineLockedPct: number;
  /** Mega-Wave Booking A flat staged modeled ceiling (76.73%). */
  megaWaveBookingAHeadlineCeilingPct: number;
  /** Mega-Wave primary policy-aligned drug-free simplified track (Strict Gate 28-A, Design D H2 = 0.92 held fixed) modular figure. */
  megaWavePrimaryDrugFreeStrictG28AModularPct: number;
  /** Mega-Wave primary policy-aligned drug-free simplified track (Strict Gate 28-A, Design D H2 = 0.92 held fixed) locked figure. */
  megaWavePrimaryDrugFreeStrictG28ALockedPct: number;
  /** Mega-Wave primary drug-free Strict Gate 28-A pure Mega-Wave band lower bound (D H2 = 0.92 held fixed). */
  megaWavePrimaryDrugFreeStrictG28ALowPct: number;
  /** Mega-Wave primary drug-free Strict Gate 28-A pure Mega-Wave band upper bound (D H2 = 0.92 held fixed). */
  megaWavePrimaryDrugFreeStrictG28AHighPct: number;
  /** Uncalibrated conditional Design D H2 = 0.93 engineering sensitivity (Strict Gate 28-A) modular figure. */
  megaWaveUncalibratedCondDesignDH2093SensStrictG28AModularPct: number;
  /** Uncalibrated conditional Design D H2 = 0.93 engineering sensitivity (Strict Gate 28-A) locked figure. */
  megaWaveUncalibratedCondDesignDH2093SensStrictG28ALockedPct: number;
  /** Mega-Wave primary policy-aligned drug-free simplified track (Arch-1, Design D H2 = 0.92 held fixed) modular figure. */
  megaWavePrimaryDrugFreeArch1ModularPct: number;
  /** Mega-Wave primary policy-aligned drug-free simplified track (Arch-1, Design D H2 = 0.92 held fixed) locked figure. */
  megaWavePrimaryDrugFreeArch1LockedPct: number;
  /** Mega-Wave primary drug-free Arch-1 pure Mega-Wave band lower bound (D H2 = 0.92 held fixed). */
  megaWavePrimaryDrugFreeArch1LowPct: number;
  /** Mega-Wave primary drug-free Arch-1 pure Mega-Wave band upper bound (D H2 = 0.92 held fixed). */
  megaWavePrimaryDrugFreeArch1HighPct: number;
  /** Uncalibrated conditional Design D H2 = 0.93 engineering sensitivity (Arch-1) modular figure. */
  megaWaveUncalibratedCondDesignDH2093SensArch1ModularPct: number;
  /** Uncalibrated conditional Design D H2 = 0.93 engineering sensitivity (Arch-1) locked figure. */
  megaWaveUncalibratedCondDesignDH2093SensArch1LockedPct: number;
  /** Tri-state HOLD-aware 2,304-state EV p_hold = 0.00 upper sensitivity (Strict Gate 28-A, weighted cond. MW-C5b at p5b = 0.45). */
  megaWaveTristatePhold0UpperSensStrictG28AModularPct: number;
  /** Tri-state HOLD-aware 2,304-state EV p_hold = 0.00 upper sensitivity (Arch-1, weighted cond. MW-C5b at p5b = 0.45). */
  megaWaveTristatePhold0UpperSensArch1ModularPct: number;
  /** Tri-state HOLD-aware 2,304-state EV p_hold = 0.50 midpoint (Strict Gate 28-A, weighted cond. MW-C5b at p5b = 0.45). */
  megaWaveTristatePhold050MidpointStrictG28AModularPct: number;
  /** Tri-state HOLD-aware 2,304-state EV p_hold = 0.50 midpoint (Arch-1, weighted cond. MW-C5b at p5b = 0.45). */
  megaWaveTristatePhold050MidpointArch1ModularPct: number;
  /** Tri-state HOLD-aware 2,304-state EV p_hold = 1.00 no-fallback-credit endpoint (Strict Gate 28-A, weighted cond. MW-C5b at p5b = 0.45). */
  megaWaveTristatePhold1NoFallbackStrictG28AModularPct: number;
  /** Tri-state HOLD-aware 2,304-state EV p_hold = 1.00 no-fallback-credit endpoint (Arch-1, weighted cond. MW-C5b at p5b = 0.45). */
  megaWaveTristatePhold1NoFallbackArch1ModularPct: number;
  /** Retired-GATE-40 counterfactual 3,072-state EV (Strict Gate 28-A; NOT active under Booking A). */
  megaWaveRetiredGate40Counterfactual3072StrictG28AModularPct: number;
  /** Retired-GATE-40 counterfactual 3,072-state EV (Arch-1; NOT active under Booking A). */
  megaWaveRetiredGate40Counterfactual3072Arch1ModularPct: number;
  /** Live regulated Gate 28-A 88% -> 90% H1 promotion ONLY (Design D H2 = 0.92 held fixed) modular figure. */
  megaWaveLiveGate28ARegulated90OnlyModularPct: number;
  /** Uncalibrated conditional Design D H2 = 0.93 engineering sensitivity paired with live Gate 28-A 88% -> 90% modular figure. */
  megaWaveUncalibratedCondDesignDH2093SensGate28A90ModularPct: number;
  /** Joint hypothetical multi-assumption sensitivity: H1 0.94/0.970, CCL22 held (NOT a Gate 28-A unlock). */
  megaWaveJointHypotheticalSensH194Ccl22HeldModularPct: number;
  /** Joint hypothetical multi-assumption sensitivity: H1 0.94/0.970 + Route-4 omentum, CCL22 held (NOT a Gate 28-A unlock). */
  megaWaveJointHypotheticalSensH194PlusR4Ccl22HeldModularPct: number;
  /** Joint hypothetical multi-assumption sensitivity: H1 0.94/0.970 + held 2x CCL22 (NOT a Gate 28-A unlock). */
  megaWaveJointHypotheticalSensH194Plus2xCcl22ModularPct: number;
  /** Joint hypothetical multi-assumption sensitivity: H1 0.94/0.970 + Route-4 omentum + held 2x CCL22 (NOT a Gate 28-A unlock). */
  megaWaveJointHypotheticalSensH194PlusR4Plus2xCcl22ModularPct: number;
  /** Joint hypothetical multi-assumption sensitivity route-level ceiling: H1 0.94/0.970 + Route-4 omentum + held 2x CCL22. */
  megaWaveJointHypotheticalSensH194PlusR4Plus2xCcl22RouteCeilingPct: number;
  /** Tri-state HOLD-aware 2,304-state EV lower endpoint holding Design D H2 = 0.92 fixed (p5b = 0.00). */
  megaWaveTristateH2092HeldLowPct: number;
  /** Tri-state HOLD-aware 2,304-state EV upper endpoint holding Design D H2 = 0.92 fixed (p5b = 0.00). */
  megaWaveTristateH2092HeldHighPct: number;
  /** Parallel Track-2 (IIP-0069 / GATE-46-FTO) conditional scenario modeling lower bound (Track 2A modular). */
  megaWaveTrack2CondLowPct: number;
  /** Parallel Track-2 (IIP-0069 / GATE-46-FTO) Track 2A locked figure. */
  megaWaveTrack2CondLowLockedPct: number;
  /** Parallel Track-2 (IIP-0069 / GATE-46-FTO) conditional scenario modeling upper bound (Track 2C-3 modular). */
  megaWaveTrack2CondHighPct: number;
  /** Parallel Track-2 (IIP-0069 / GATE-46-FTO) Track 2C-3 locked figure. */
  megaWaveTrack2CondHighLockedPct: number;
  /** Parallel Track-2 paired FTO-13-excluded T2C-3-noFTO13 endpoint (X-eligible modular). */
  megaWaveTrack2NoFto13XEligiblePct: number;
  /** Parallel Track-2 paired FTO-13-excluded T2C-3-noFTO13 endpoint (X-eligible locked). */
  megaWaveTrack2NoFto13XEligibleLockedPct: number;
  /** Parallel Track-2 paired FTO-13-excluded T2C-3-noFTO13 endpoint (no-X universal modular). */
  megaWaveTrack2NoFto13NoXPct: number;
  /** Parallel Track-2 paired FTO-13-excluded T2C-3-noFTO13 endpoint (no-X universal locked). */
  megaWaveTrack2NoFto13NoXLockedPct: number;
  /** Track 2 v2 (IIP-0073..0076 / WS7 v2.14.0): historical IIP-0069 E0 comparator modular (phi = 0.50). */
  track2V2BaselineE0ModularPct: number;
  /** Track 2 v2: historical IIP-0069 E0 comparator locked (phi = 0.50). */
  track2V2BaselineE0LockedPct: number;
  /** Track 2 v2: PD-L1-free pre-G48-08 2-route counterfactual modular (phi = 0.50). */
  track2V2CounterfactualNoPdl1PreG48ModularPct: number;
  /** Track 2 v2: hardware waterfall adding R2-Open only (3 passive routes, modular, phi = 0.50). */
  track2V2HardwarePlusR2ModularPct: number;
  /** Track 2 v2: hardware waterfall adding 4A-OpenV3 candidate lead (4 routes, modular, phi = 0.50). */
  track2V2HardwarePlus4AModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core strictly zero-drug modular (phi = 0.50; includes Kyoto/CiRA licence-dependent X-Open-v2). */
  track2V2EarnedCore3ArmZeroDrugModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core strictly zero-drug locked (phi = 0.50). */
  track2V2EarnedCore3ArmZeroDrugLockedPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core strictly zero-drug modular (phi = 0.25). */
  track2V2EarnedCore3ArmZeroDrugPhi025ModularPct: number;
  /** Track 2 v2 Tier-1 2-arm no-X fallback strictly zero-drug modular (phi = 0.50; excludes the Open-C HLA-C licence assumption (FTO-14). Kyoto/CiRA reprogramming and source-line review (FTO-07) stays open under Gate 46). */
  track2V2EarnedCore2ArmNoXZeroDrugModularPct: number;
  /** Track 2 v2 Tier-1 2-arm no-X fallback strictly zero-drug locked (phi = 0.50). */
  track2V2EarnedCore2ArmNoXZeroDrugLockedPct: number;
  /** Track 2 v2 Tier-1 2-arm no-X fallback strictly zero-drug modular (phi = 0.25). */
  track2V2EarnedCore2ArmNoXZeroDrugPhi025ModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core optional 1-day Thymoglobuline nominal modular (phi = 0.50, unvalidated graft model). */
  track2V2EarnedCore3ArmMeldAtgModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core optional 1-day Thymoglobuline nominal locked (phi = 0.50). */
  track2V2EarnedCore3ArmMeldAtgLockedPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core optional 1-day Thymoglobuline nominal modular (phi = 0.25). */
  track2V2EarnedCore3ArmMeldAtgPhi025ModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core optional 1-day Thymoglobuline paired AE downside modular (phi = 0.50). */
  track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core optional 1-day Thymoglobuline paired AE downside modular (phi = 0.25). */
  track2V2EarnedCore3ArmMeldAtgAeDownsidePhi025Pct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core Gate 28-A shared-gate H1 strictly zero-drug modular (phi = 0.50). */
  track2V2EarnedGate28A3ArmZeroDrugModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core Gate 28-A shared-gate H1 strictly zero-drug locked (phi = 0.50). */
  track2V2EarnedGate28A3ArmZeroDrugLockedPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core Gate 28-A shared-gate H1 strictly zero-drug modular (phi = 0.25). */
  track2V2EarnedGate28A3ArmZeroDrugPhi025ModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core Gate 28-A optional 1-day Thymoglobuline nominal modular (phi = 0.50). */
  track2V2EarnedGate28A3ArmMeldAtgModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core Gate 28-A optional 1-day Thymoglobuline nominal locked (phi = 0.50). */
  track2V2EarnedGate28A3ArmMeldAtgLockedPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core Gate 28-A optional 1-day Thymoglobuline nominal modular (phi = 0.25). */
  track2V2EarnedGate28A3ArmMeldAtgPhi025ModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core Gate 28-A optional 1-day Thymoglobuline paired AE downside modular (phi = 0.50). */
  track2V2EarnedGate28A3ArmMeldAtgAeDownsideModularPct: number;
  /** Track 2 v2 Tier-1 locked 3-arm core Gate 28-A optional 1-day Thymoglobuline paired AE downside modular (phi = 0.25). */
  track2V2EarnedGate28A3ArmMeldAtgAeDownsidePhi025Pct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged follow-on strictly zero-drug modular (phi = 0.50). */
  track2V2Staged5ArmZeroDrugModularPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged follow-on strictly zero-drug locked (phi = 0.50). */
  track2V2Staged5ArmZeroDrugLockedPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged follow-on strictly zero-drug modular (phi = 0.25). */
  track2V2Staged5ArmZeroDrugPhi025ModularPct: number;
  /** Track 2 v2 Tier-2 conditional 4-arm no-X follow-on strictly zero-drug modular (phi = 0.50). */
  track2V2Staged4ArmNoXZeroDrugModularPct: number;
  /** Track 2 v2 Tier-2 conditional 4-arm no-X follow-on strictly zero-drug locked (phi = 0.50). */
  track2V2Staged4ArmNoXZeroDrugLockedPct: number;
  /** Track 2 v2 Tier-2 conditional 4-arm no-X follow-on strictly zero-drug modular (phi = 0.25). */
  track2V2Staged4ArmNoXZeroDrugPhi025ModularPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged follow-on optional 1-day Thymoglobuline nominal modular (phi = 0.50). */
  track2V2Staged5ArmMeldAtgModularPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged follow-on optional 1-day Thymoglobuline nominal locked (phi = 0.50). */
  track2V2Staged5ArmMeldAtgLockedPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged follow-on optional 1-day Thymoglobuline nominal modular (phi = 0.25). */
  track2V2Staged5ArmMeldAtgPhi025ModularPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged follow-on optional 1-day Thymoglobuline paired AE downside modular (phi = 0.50). */
  track2V2Staged5ArmMeldAtgAeDownsideModularPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged follow-on optional 1-day Thymoglobuline paired AE downside modular (phi = 0.25). */
  track2V2Staged5ArmMeldAtgAeDownsidePhi025Pct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged Gate 28-A shared-gate dependence sensitivity strictly zero-drug modular (phi = 0.50). */
  track2V2StagedGate28A5ArmZeroDrugModularPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged Gate 28-A shared-gate dependence sensitivity strictly zero-drug locked (phi = 0.50). */
  track2V2StagedGate28A5ArmZeroDrugLockedPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged Gate 28-A shared-gate dependence sensitivity strictly zero-drug modular (phi = 0.25). */
  track2V2StagedGate28A5ArmZeroDrugPhi025ModularPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged Gate 28-A optional 1-day Thymoglobuline nominal modular (phi = 0.50). */
  track2V2StagedGate28A5ArmMeldAtgModularPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged Gate 28-A optional 1-day Thymoglobuline nominal locked (phi = 0.50). */
  track2V2StagedGate28A5ArmMeldAtgLockedPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged Gate 28-A optional 1-day Thymoglobuline nominal modular (phi = 0.25). */
  track2V2StagedGate28A5ArmMeldAtgPhi025ModularPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged Gate 28-A optional 1-day Thymoglobuline paired AE downside modular (phi = 0.50). */
  track2V2StagedGate28A5ArmMeldAtgAeDownsideModularPct: number;
  /** Track 2 v2 Tier-2 conditional 5-arm staged Gate 28-A optional 1-day Thymoglobuline paired AE downside modular (phi = 0.25). */
  track2V2StagedGate28A5ArmMeldAtgAeDownsidePhi025Pct: number;
  /** IIP-0085 conditional Class-0 six-arm research scenario strict modular (phi = 0.50; active baselines unchanged). */
  open80Class0SixArmStrictModularPct: number;
  /** IIP-0085 conditional Class-0 six-arm research scenario central modular (phi = 0.25, staged Open headline). */
  open80Class0SixArmCentralModularPct: number;
  /** IIP-0085 conditional Class-0 six-arm central six-home pairing lock (phi = 0.25). */
  open80Class0SixArmCentralLockedPct: number;
  /** IIP-0085 conditional Class-0 six-arm central flexible-routing pairwise lower bound (phi = 0.25). */
  open80Class0SixArmCentralFlexWmPwPct: number;
  /** IIP-0085 conditional Class-0 six-arm independent six-home pairing lock (phi = 0.50). */
  open80Class0SixArmIndepSixHomeLockPct: number;
  /** IIP-0085 conditional Class-0 six-arm flexible-routing pairwise lower bound (WM-PW, 6x6 only). */
  open80Class0SixArmFlexWmPwPct: number;
  /** IIP-0085 feasible pairwise-constrained six-home counterexample (0 pair residue). */
  open80Class0SixArmSixHomePwCounterexamplePct: number;
  /** IIP-0085 five-arm comparator withholding Auto-GINS-Open under GY-036(3) central modular (phi = 0.25). */
  open80Class0FiveArmGinsWithheldCentralModularPct: number;
  /** IIP-0085 five-arm comparator withholding Auto-GINS-Open under GY-036(3) modular (phi = 0.50). */
  open80Class0FiveArmGinsWithheldModularPct: number;
  /** IIP-0085 five-arm comparator withholding Auto-GINS-Open under GY-036(3) five-home lock (phi = 0.50). */
  open80Class0FiveArmGinsWithheldLockedPct: number;
  /** IIP-0085 no-extra-pump-benefit (C05a-d) six-home lock lower bound across 12 cases. */
  open80Class0NoAidLockLowPct: number;
  /** IIP-0085 no-extra-pump-benefit (C05a-d) six-home lock upper bound across 12 cases. */
  open80Class0NoAidLockHighPct: number;
  /** IIP-0085 39-stress combined six-home lock floor. */
  open80Class0StressLockFloorPct: number;
  /** IIP-0085 0.90 log-risk exponent absolute D-Open H3 uplift transfer share on Lead. */
  open80Class0UpliftTransferSharePct: number;
  /** IIP-0085 literal 90% absolute uplift six-home lock on Lead. */
  open80Class0Literal90UpliftLockPct: number;
  /** IIP-0085 GY-043 sensitivity holding Open-N and Arm-Z H2 at live 80% six-home lock on Lead. */
  open80Class0Gy043Live80LockPct: number;
  /** IIP-0087 includes held Open-G. It assumes a short course of anti-rejection drugs around transplant with planned complete withdrawal. */
  primaryOpenPathwayZeroLifelongIsPct: number;
  /** Same pathway and assumptions, excluding held Open-G. The remaining four include the provisional Open-Z variant. */
  primaryOpenPathwayExOpenGPct: number;
  primaryOpenPathwayZeroLifelongIsZeroBackupPct: number;
  primaryOpenPathwayZeroLifelongIsFloorAdjustedPct: number;
  /** IIP-0086 Zero-Drug Foundation (4 zero-licence Class 0 arms, unchanged IIP-0085 hurdle law). */
  zeroDrugFoundationFourDesignUnchangedIip85Pct: number;
  zeroDrugFoundationFourDesignUnchangedStricterPct: number;
  zeroDrugFoundationNineEdgeUnchangedIip85Pct: number;
  zeroDrugFoundationNineEdgeUnchangedStricterPct: number;
  zeroDrugFoundationStagedConservativePct: number;
  zeroDrugFoundationStagedUpsidePct: number;
}

const KINDS: readonly string[] = ['shown', 'partial', 'unknown'];

function percent(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(`success-probability.json: ${where} must be a number from 0 to 100.`);
  }
  return value;
}

function words(value: unknown, where: string, required = true): string {
  if (typeof value !== 'string' || (required && value.trim() === '')) {
    throw new Error(`success-probability.json: ${where} must be text${required ? ' and cannot be empty' : ''}.`);
  }
  return value;
}

if (typeof data.lastUpdated !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.lastUpdated)) {
  throw new Error('success-probability.json: lastUpdated must be a date like 2026-10-26.');
}
if (!Array.isArray(data.gates) || data.gates.length === 0) {
  throw new Error('success-probability.json: gates must be a list with at least one hurdle.');
}

export const oddsLastUpdated: string = data.lastUpdated;
export const oddsLaunchSingle: number = percent(
  (data as { launchBaseline?: { singleArmPct?: unknown } }).launchBaseline?.singleArmPct ?? 21,
  'launchBaseline.singleArmPct',
);
export const oddsLaunchThree: number = percent(
  (data as { launchBaseline?: { threeArmPct?: unknown } }).launchBaseline?.threeArmPct ?? 37,
  'launchBaseline.threeArmPct',
);

const rawScenarios = (data as { portfolioScenarios?: Record<string, unknown> }).portfolioScenarios;
export const oddsPortfolioScenarios: PortfolioScenarios = {
  sharedAxLockedPct: percent(rawScenarios?.sharedAxLockedPct ?? 50.78, 'portfolioScenarios.sharedAxLockedPct'),
  sharedAxModularPct: percent(rawScenarios?.sharedAxModularPct ?? 54.12, 'portfolioScenarios.sharedAxModularPct'),
  legacyThreeSlotLockedPct: percent(rawScenarios?.legacyThreeSlotLockedPct ?? 52.59, 'portfolioScenarios.legacyThreeSlotLockedPct'),
  legacyThreeSlotModularPct: percent(rawScenarios?.legacyThreeSlotModularPct ?? 55.63, 'portfolioScenarios.legacyThreeSlotModularPct'),
  commonShockCeilingPct: percent(rawScenarios?.commonShockCeilingPct ?? 57.92, 'portfolioScenarios.commonShockCeilingPct'),
  fiveArmStagedLockedPct: percent(rawScenarios?.fiveArmStagedLockedPct ?? 60.64, 'portfolioScenarios.fiveArmStagedLockedPct'),
  fiveArmStagedModularPct: percent(rawScenarios?.fiveArmStagedModularPct ?? 61.59, 'portfolioScenarios.fiveArmStagedModularPct'),
  fiveArmStagedCeilingPct: percent(rawScenarios?.fiveArmStagedCeilingPct ?? 66.41, 'portfolioScenarios.fiveArmStagedCeilingPct'),
  fiveArmNestedLockedPct: percent(rawScenarios?.fiveArmNestedLockedPct ?? 63.41, 'portfolioScenarios.fiveArmNestedLockedPct'),
  fiveArmNestedModularPct: percent(rawScenarios?.fiveArmNestedModularPct ?? 64.46, 'portfolioScenarios.fiveArmNestedModularPct'),
  wave5Comp1ZeroDrugLockedPct: percent(rawScenarios?.wave5Comp1ZeroDrugLockedPct ?? 64.47, 'portfolioScenarios.wave5Comp1ZeroDrugLockedPct'),
  wave5Comp1ZeroDrugModularPct: percent(rawScenarios?.wave5Comp1ZeroDrugModularPct ?? 65.04, 'portfolioScenarios.wave5Comp1ZeroDrugModularPct'),
  wave5ZeroDrugLockedPct: percent(rawScenarios?.wave5ZeroDrugLockedPct ?? 66.01, 'portfolioScenarios.wave5ZeroDrugLockedPct'),
  wave5ZeroDrugModularPct: percent(rawScenarios?.wave5ZeroDrugModularPct ?? 66.57, 'portfolioScenarios.wave5ZeroDrugModularPct'),
  wave5ZeroDrugCeilingPct: percent(rawScenarios?.wave5ZeroDrugCeilingPct ?? 70.59, 'portfolioScenarios.wave5ZeroDrugCeilingPct'),
  wave5WithResetLockedPct: percent(rawScenarios?.wave5WithResetLockedPct ?? 66.65, 'portfolioScenarios.wave5WithResetLockedPct'),
  wave5WithResetModularPct: percent(rawScenarios?.wave5WithResetModularPct ?? 67.21, 'portfolioScenarios.wave5WithResetModularPct'),
  wave5WithResetCeilingPct: percent(rawScenarios?.wave5WithResetCeilingPct ?? 71.27, 'portfolioScenarios.wave5WithResetCeilingPct'),
  wave6FiveArmConsLockedPct: percent(rawScenarios?.wave6FiveArmConsLockedPct ?? 66.77, 'portfolioScenarios.wave6FiveArmConsLockedPct'),
  wave6FiveArmConsModularPct: percent(rawScenarios?.wave6FiveArmConsModularPct ?? 68.51, 'portfolioScenarios.wave6FiveArmConsModularPct'),
  wave6FiveArmCentralLockedPct: percent(rawScenarios?.wave6FiveArmCentralLockedPct ?? 68.46, 'portfolioScenarios.wave6FiveArmCentralLockedPct'),
  wave6FiveArmCentralModularPct: percent(rawScenarios?.wave6FiveArmCentralModularPct ?? 70.16, 'portfolioScenarios.wave6FiveArmCentralModularPct'),
  wave6FiveArmCentralCeilingPct: percent(rawScenarios?.wave6FiveArmCentralCeilingPct ?? 73.40, 'portfolioScenarios.wave6FiveArmCentralCeilingPct'),
  wave6SixArmConsLockedPct: percent(rawScenarios?.wave6SixArmConsLockedPct ?? 68.88, 'portfolioScenarios.wave6SixArmConsLockedPct'),
  wave6SixArmConsModularPct: percent(rawScenarios?.wave6SixArmConsModularPct ?? 70.11, 'portfolioScenarios.wave6SixArmConsModularPct'),
  wave6SixArmCentralLockedPct: percent(rawScenarios?.wave6SixArmCentralLockedPct ?? 70.60, 'portfolioScenarios.wave6SixArmCentralLockedPct'),
  wave6SixArmCentralModularPct: percent(rawScenarios?.wave6SixArmCentralModularPct ?? 71.79, 'portfolioScenarios.wave6SixArmCentralModularPct'),
  wave6SixArmCentralCeilingPct: percent(rawScenarios?.wave6SixArmCentralCeilingPct ?? 74.96, 'portfolioScenarios.wave6SixArmCentralCeilingPct'),
  wave6SixArmCentralStrassenLowPct: percent(rawScenarios?.wave6SixArmCentralStrassenLowPct ?? 66.76, 'portfolioScenarios.wave6SixArmCentralStrassenLowPct'),
  wave6SixArmCentralStrassenHighPct: percent(rawScenarios?.wave6SixArmCentralStrassenHighPct ?? 77.29, 'portfolioScenarios.wave6SixArmCentralStrassenHighPct'),
  wave6ScenarioAvg24CentralLockedPct: percent(rawScenarios?.wave6ScenarioAvg24CentralLockedPct ?? 62.59, 'portfolioScenarios.wave6ScenarioAvg24CentralLockedPct'),
  wave6ScenarioAvg24CentralModularPct: percent(rawScenarios?.wave6ScenarioAvg24CentralModularPct ?? 63.47, 'portfolioScenarios.wave6ScenarioAvg24CentralModularPct'),
  wave6ScenarioAvg24CentralLpLowPct: percent(rawScenarios?.wave6ScenarioAvg24CentralLpLowPct ?? 62.00, 'portfolioScenarios.wave6ScenarioAvg24CentralLpLowPct'),
  wave6ScenarioAvg24CentralLpHighPct: percent(rawScenarios?.wave6ScenarioAvg24CentralLpHighPct ?? 65.06, 'portfolioScenarios.wave6ScenarioAvg24CentralLpHighPct'),
  wave7StandalonePirfenidoneModularPct: percent(rawScenarios?.wave7StandalonePirfenidoneModularPct ?? 72.53, 'portfolioScenarios.wave7StandalonePirfenidoneModularPct'),
  wave7StandaloneDeucravacitinibModularPct: percent(rawScenarios?.wave7StandaloneDeucravacitinibModularPct ?? 72.51, 'portfolioScenarios.wave7StandaloneDeucravacitinibModularPct'),
  wave7StandaloneChannelCModularPct: percent(rawScenarios?.wave7StandaloneChannelCModularPct ?? 72.30, 'portfolioScenarios.wave7StandaloneChannelCModularPct'),
  wave7SixArmCentralLockedPct: percent(rawScenarios?.wave7SixArmCentralLockedPct ?? 72.42, 'portfolioScenarios.wave7SixArmCentralLockedPct'),
  wave7SixArmCentralModularPct: percent(rawScenarios?.wave7SixArmCentralModularPct ?? 73.52, 'portfolioScenarios.wave7SixArmCentralModularPct'),
  wave7SixArmCentralCeilingPct: percent(rawScenarios?.wave7SixArmCentralCeilingPct ?? 76.73, 'portfolioScenarios.wave7SixArmCentralCeilingPct'),
  wave7SixArmCeilLiftLowPct: percent(rawScenarios?.wave7SixArmCeilLiftLowPct ?? 72.98, 'portfolioScenarios.wave7SixArmCeilLiftLowPct'),
  wave7SixArmCeilLiftHighPct: percent(rawScenarios?.wave7SixArmCeilLiftHighPct ?? 74.07, 'portfolioScenarios.wave7SixArmCeilLiftHighPct'),
  wave7SixArmZeroH2LiftModularPct: percent(rawScenarios?.wave7SixArmZeroH2LiftModularPct ?? 73.32, 'portfolioScenarios.wave7SixArmZeroH2LiftModularPct'),
  wave7SixArmFixedCeilLowPct: percent(rawScenarios?.wave7SixArmFixedCeilLowPct ?? 71.92, 'portfolioScenarios.wave7SixArmFixedCeilLowPct'),
  wave7SixArmFixedCeilHighPct: percent(rawScenarios?.wave7SixArmFixedCeilHighPct ?? 72.09, 'portfolioScenarios.wave7SixArmFixedCeilHighPct'),
  wave7ScenarioAvg192CentralModularPct: percent(rawScenarios?.wave7ScenarioAvg192CentralModularPct ?? 64.44, 'portfolioScenarios.wave7ScenarioAvg192CentralModularPct'),
  wave7ScenarioAvg192FoundryCondLowPct: percent(rawScenarios?.wave7ScenarioAvg192FoundryCondLowPct ?? 64.14, 'portfolioScenarios.wave7ScenarioAvg192FoundryCondLowPct'),
  wave7ScenarioAvg192FoundryCondHighPct: percent(rawScenarios?.wave7ScenarioAvg192FoundryCondHighPct ?? 64.25, 'portfolioScenarios.wave7ScenarioAvg192FoundryCondHighPct'),
  megaWaveBookingAHeadlineModularPct: percent(rawScenarios?.megaWaveBookingAHeadlineModularPct ?? 73.52, 'portfolioScenarios.megaWaveBookingAHeadlineModularPct'),
  megaWaveBookingAHeadlineLockedPct: percent(rawScenarios?.megaWaveBookingAHeadlineLockedPct ?? 72.42, 'portfolioScenarios.megaWaveBookingAHeadlineLockedPct'),
  megaWaveBookingAHeadlineCeilingPct: percent(rawScenarios?.megaWaveBookingAHeadlineCeilingPct ?? 76.73, 'portfolioScenarios.megaWaveBookingAHeadlineCeilingPct'),
  megaWavePrimaryDrugFreeStrictG28AModularPct: percent(rawScenarios?.megaWavePrimaryDrugFreeStrictG28AModularPct ?? 73.05, 'portfolioScenarios.megaWavePrimaryDrugFreeStrictG28AModularPct'),
  megaWavePrimaryDrugFreeStrictG28ALockedPct: percent(rawScenarios?.megaWavePrimaryDrugFreeStrictG28ALockedPct ?? 71.90, 'portfolioScenarios.megaWavePrimaryDrugFreeStrictG28ALockedPct'),
  megaWavePrimaryDrugFreeStrictG28ALowPct: percent(rawScenarios?.megaWavePrimaryDrugFreeStrictG28ALowPct ?? 72.76, 'portfolioScenarios.megaWavePrimaryDrugFreeStrictG28ALowPct'),
  megaWavePrimaryDrugFreeStrictG28AHighPct: percent(rawScenarios?.megaWavePrimaryDrugFreeStrictG28AHighPct ?? 73.37, 'portfolioScenarios.megaWavePrimaryDrugFreeStrictG28AHighPct'),
  megaWaveUncalibratedCondDesignDH2093SensStrictG28AModularPct: percent(rawScenarios?.megaWaveUncalibratedCondDesignDH2093SensStrictG28AModularPct ?? 73.11, 'portfolioScenarios.megaWaveUncalibratedCondDesignDH2093SensStrictG28AModularPct'),
  megaWaveUncalibratedCondDesignDH2093SensStrictG28ALockedPct: percent(rawScenarios?.megaWaveUncalibratedCondDesignDH2093SensStrictG28ALockedPct ?? 71.96, 'portfolioScenarios.megaWaveUncalibratedCondDesignDH2093SensStrictG28ALockedPct'),
  megaWavePrimaryDrugFreeArch1ModularPct: percent(rawScenarios?.megaWavePrimaryDrugFreeArch1ModularPct ?? 73.20, 'portfolioScenarios.megaWavePrimaryDrugFreeArch1ModularPct'),
  megaWavePrimaryDrugFreeArch1LockedPct: percent(rawScenarios?.megaWavePrimaryDrugFreeArch1LockedPct ?? 72.04, 'portfolioScenarios.megaWavePrimaryDrugFreeArch1LockedPct'),
  megaWavePrimaryDrugFreeArch1LowPct: percent(rawScenarios?.megaWavePrimaryDrugFreeArch1LowPct ?? 72.86, 'portfolioScenarios.megaWavePrimaryDrugFreeArch1LowPct'),
  megaWavePrimaryDrugFreeArch1HighPct: percent(rawScenarios?.megaWavePrimaryDrugFreeArch1HighPct ?? 73.66, 'portfolioScenarios.megaWavePrimaryDrugFreeArch1HighPct'),
  megaWaveUncalibratedCondDesignDH2093SensArch1ModularPct: percent(rawScenarios?.megaWaveUncalibratedCondDesignDH2093SensArch1ModularPct ?? 73.25, 'portfolioScenarios.megaWaveUncalibratedCondDesignDH2093SensArch1ModularPct'),
  megaWaveUncalibratedCondDesignDH2093SensArch1LockedPct: percent(rawScenarios?.megaWaveUncalibratedCondDesignDH2093SensArch1LockedPct ?? 72.09, 'portfolioScenarios.megaWaveUncalibratedCondDesignDH2093SensArch1LockedPct'),
  megaWaveTristatePhold0UpperSensStrictG28AModularPct: percent(rawScenarios?.megaWaveTristatePhold0UpperSensStrictG28AModularPct ?? 64.32, 'portfolioScenarios.megaWaveTristatePhold0UpperSensStrictG28AModularPct'),
  megaWaveTristatePhold0UpperSensArch1ModularPct: percent(rawScenarios?.megaWaveTristatePhold0UpperSensArch1ModularPct ?? 64.33, 'portfolioScenarios.megaWaveTristatePhold0UpperSensArch1ModularPct'),
  megaWaveTristatePhold050MidpointStrictG28AModularPct: percent(rawScenarios?.megaWaveTristatePhold050MidpointStrictG28AModularPct ?? 64.22, 'portfolioScenarios.megaWaveTristatePhold050MidpointStrictG28AModularPct'),
  megaWaveTristatePhold050MidpointArch1ModularPct: percent(rawScenarios?.megaWaveTristatePhold050MidpointArch1ModularPct ?? 64.23, 'portfolioScenarios.megaWaveTristatePhold050MidpointArch1ModularPct'),
  megaWaveTristatePhold1NoFallbackStrictG28AModularPct: percent(rawScenarios?.megaWaveTristatePhold1NoFallbackStrictG28AModularPct ?? 64.12, 'portfolioScenarios.megaWaveTristatePhold1NoFallbackStrictG28AModularPct'),
  megaWaveTristatePhold1NoFallbackArch1ModularPct: percent(rawScenarios?.megaWaveTristatePhold1NoFallbackArch1ModularPct ?? 64.13, 'portfolioScenarios.megaWaveTristatePhold1NoFallbackArch1ModularPct'),
  megaWaveRetiredGate40Counterfactual3072StrictG28AModularPct: percent(rawScenarios?.megaWaveRetiredGate40Counterfactual3072StrictG28AModularPct ?? 64.53, 'portfolioScenarios.megaWaveRetiredGate40Counterfactual3072StrictG28AModularPct'),
  megaWaveRetiredGate40Counterfactual3072Arch1ModularPct: percent(rawScenarios?.megaWaveRetiredGate40Counterfactual3072Arch1ModularPct ?? 64.54, 'portfolioScenarios.megaWaveRetiredGate40Counterfactual3072Arch1ModularPct'),
  megaWaveLiveGate28ARegulated90OnlyModularPct: percent(rawScenarios?.megaWaveLiveGate28ARegulated90OnlyModularPct ?? 74.05, 'portfolioScenarios.megaWaveLiveGate28ARegulated90OnlyModularPct'),
  megaWaveUncalibratedCondDesignDH2093SensGate28A90ModularPct: percent(rawScenarios?.megaWaveUncalibratedCondDesignDH2093SensGate28A90ModularPct ?? 74.11, 'portfolioScenarios.megaWaveUncalibratedCondDesignDH2093SensGate28A90ModularPct'),
  megaWaveJointHypotheticalSensH194Ccl22HeldModularPct: percent(rawScenarios?.megaWaveJointHypotheticalSensH194Ccl22HeldModularPct ?? 77.67, 'portfolioScenarios.megaWaveJointHypotheticalSensH194Ccl22HeldModularPct'),
  megaWaveJointHypotheticalSensH194PlusR4Ccl22HeldModularPct: percent(rawScenarios?.megaWaveJointHypotheticalSensH194PlusR4Ccl22HeldModularPct ?? 78.65, 'portfolioScenarios.megaWaveJointHypotheticalSensH194PlusR4Ccl22HeldModularPct'),
  megaWaveJointHypotheticalSensH194Plus2xCcl22ModularPct: percent(rawScenarios?.megaWaveJointHypotheticalSensH194Plus2xCcl22ModularPct ?? 78.03, 'portfolioScenarios.megaWaveJointHypotheticalSensH194Plus2xCcl22ModularPct'),
  megaWaveJointHypotheticalSensH194PlusR4Plus2xCcl22ModularPct: percent(rawScenarios?.megaWaveJointHypotheticalSensH194PlusR4Plus2xCcl22ModularPct ?? 79.01, 'portfolioScenarios.megaWaveJointHypotheticalSensH194PlusR4Plus2xCcl22ModularPct'),
  megaWaveJointHypotheticalSensH194PlusR4Plus2xCcl22RouteCeilingPct: percent(rawScenarios?.megaWaveJointHypotheticalSensH194PlusR4Plus2xCcl22RouteCeilingPct ?? 82.05, 'portfolioScenarios.megaWaveJointHypotheticalSensH194PlusR4Plus2xCcl22RouteCeilingPct'),
  megaWaveTristateH2092HeldLowPct: percent(rawScenarios?.megaWaveTristateH2092HeldLowPct ?? 64.11, 'portfolioScenarios.megaWaveTristateH2092HeldLowPct'),
  megaWaveTristateH2092HeldHighPct: percent(rawScenarios?.megaWaveTristateH2092HeldHighPct ?? 64.32, 'portfolioScenarios.megaWaveTristateH2092HeldHighPct'),
  megaWaveTrack2CondLowPct: percent(rawScenarios?.megaWaveTrack2CondLowPct ?? 43.77, 'portfolioScenarios.megaWaveTrack2CondLowPct'),
  megaWaveTrack2CondLowLockedPct: percent(rawScenarios?.megaWaveTrack2CondLowLockedPct ?? 39.04, 'portfolioScenarios.megaWaveTrack2CondLowLockedPct'),
  megaWaveTrack2CondHighPct: percent(rawScenarios?.megaWaveTrack2CondHighPct ?? 63.43, 'portfolioScenarios.megaWaveTrack2CondHighPct'),
  megaWaveTrack2CondHighLockedPct: percent(rawScenarios?.megaWaveTrack2CondHighLockedPct ?? 61.42, 'portfolioScenarios.megaWaveTrack2CondHighLockedPct'),
  megaWaveTrack2NoFto13XEligiblePct: percent(rawScenarios?.megaWaveTrack2NoFto13XEligiblePct ?? 61.80, 'portfolioScenarios.megaWaveTrack2NoFto13XEligiblePct'),
  megaWaveTrack2NoFto13XEligibleLockedPct: percent(rawScenarios?.megaWaveTrack2NoFto13XEligibleLockedPct ?? 59.81, 'portfolioScenarios.megaWaveTrack2NoFto13XEligibleLockedPct'),
  megaWaveTrack2NoFto13NoXPct: percent(rawScenarios?.megaWaveTrack2NoFto13NoXPct ?? 59.81, 'portfolioScenarios.megaWaveTrack2NoFto13NoXPct'),
  megaWaveTrack2NoFto13NoXLockedPct: percent(rawScenarios?.megaWaveTrack2NoFto13NoXLockedPct ?? 53.34, 'portfolioScenarios.megaWaveTrack2NoFto13NoXLockedPct'),
  track2V2BaselineE0ModularPct: percent(rawScenarios?.track2V2BaselineE0ModularPct ?? 61.80, 'portfolioScenarios.track2V2BaselineE0ModularPct'),
  track2V2BaselineE0LockedPct: percent(rawScenarios?.track2V2BaselineE0LockedPct ?? 59.81, 'portfolioScenarios.track2V2BaselineE0LockedPct'),
  track2V2CounterfactualNoPdl1PreG48ModularPct: percent(rawScenarios?.track2V2CounterfactualNoPdl1PreG48ModularPct ?? 55.72, 'portfolioScenarios.track2V2CounterfactualNoPdl1PreG48ModularPct'),
  track2V2HardwarePlusR2ModularPct: percent(rawScenarios?.track2V2HardwarePlusR2ModularPct ?? 59.37, 'portfolioScenarios.track2V2HardwarePlusR2ModularPct'),
  track2V2HardwarePlus4AModularPct: percent(rawScenarios?.track2V2HardwarePlus4AModularPct ?? 61.72, 'portfolioScenarios.track2V2HardwarePlus4AModularPct'),
  track2V2EarnedCore3ArmZeroDrugModularPct: percent(rawScenarios?.track2V2EarnedCore3ArmZeroDrugModularPct ?? 63.71, 'portfolioScenarios.track2V2EarnedCore3ArmZeroDrugModularPct'),
  track2V2EarnedCore3ArmZeroDrugLockedPct: percent(rawScenarios?.track2V2EarnedCore3ArmZeroDrugLockedPct ?? 59.28, 'portfolioScenarios.track2V2EarnedCore3ArmZeroDrugLockedPct'),
  track2V2EarnedCore3ArmZeroDrugPhi025ModularPct: percent(rawScenarios?.track2V2EarnedCore3ArmZeroDrugPhi025ModularPct ?? 66.89, 'portfolioScenarios.track2V2EarnedCore3ArmZeroDrugPhi025ModularPct'),
  track2V2EarnedCore2ArmNoXZeroDrugModularPct: percent(rawScenarios?.track2V2EarnedCore2ArmNoXZeroDrugModularPct ?? 61.88, 'portfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugModularPct'),
  track2V2EarnedCore2ArmNoXZeroDrugLockedPct: percent(rawScenarios?.track2V2EarnedCore2ArmNoXZeroDrugLockedPct ?? 55.34, 'portfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugLockedPct'),
  track2V2EarnedCore2ArmNoXZeroDrugPhi025ModularPct: percent(rawScenarios?.track2V2EarnedCore2ArmNoXZeroDrugPhi025ModularPct ?? 64.02, 'portfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugPhi025ModularPct'),
  track2V2EarnedCore3ArmMeldAtgModularPct: percent(rawScenarios?.track2V2EarnedCore3ArmMeldAtgModularPct ?? 66.76, 'portfolioScenarios.track2V2EarnedCore3ArmMeldAtgModularPct'),
  track2V2EarnedCore3ArmMeldAtgLockedPct: percent(rawScenarios?.track2V2EarnedCore3ArmMeldAtgLockedPct ?? 62.32, 'portfolioScenarios.track2V2EarnedCore3ArmMeldAtgLockedPct'),
  track2V2EarnedCore3ArmMeldAtgPhi025ModularPct: percent(rawScenarios?.track2V2EarnedCore3ArmMeldAtgPhi025ModularPct ?? 69.53, 'portfolioScenarios.track2V2EarnedCore3ArmMeldAtgPhi025ModularPct'),
  track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct: percent(rawScenarios?.track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct ?? 64.18, 'portfolioScenarios.track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct'),
  track2V2EarnedCore3ArmMeldAtgAeDownsidePhi025Pct: percent(rawScenarios?.track2V2EarnedCore3ArmMeldAtgAeDownsidePhi025Pct ?? 67.12, 'portfolioScenarios.track2V2EarnedCore3ArmMeldAtgAeDownsidePhi025Pct'),
  track2V2EarnedGate28A3ArmZeroDrugModularPct: percent(rawScenarios?.track2V2EarnedGate28A3ArmZeroDrugModularPct ?? 65.00, 'portfolioScenarios.track2V2EarnedGate28A3ArmZeroDrugModularPct'),
  track2V2EarnedGate28A3ArmZeroDrugLockedPct: percent(rawScenarios?.track2V2EarnedGate28A3ArmZeroDrugLockedPct ?? 60.43, 'portfolioScenarios.track2V2EarnedGate28A3ArmZeroDrugLockedPct'),
  track2V2EarnedGate28A3ArmZeroDrugPhi025ModularPct: percent(rawScenarios?.track2V2EarnedGate28A3ArmZeroDrugPhi025ModularPct ?? 68.25, 'portfolioScenarios.track2V2EarnedGate28A3ArmZeroDrugPhi025ModularPct'),
  track2V2EarnedGate28A3ArmMeldAtgModularPct: percent(rawScenarios?.track2V2EarnedGate28A3ArmMeldAtgModularPct ?? 68.11, 'portfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgModularPct'),
  track2V2EarnedGate28A3ArmMeldAtgLockedPct: percent(rawScenarios?.track2V2EarnedGate28A3ArmMeldAtgLockedPct ?? 63.54, 'portfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgLockedPct'),
  track2V2EarnedGate28A3ArmMeldAtgPhi025ModularPct: percent(rawScenarios?.track2V2EarnedGate28A3ArmMeldAtgPhi025ModularPct ?? 70.95, 'portfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgPhi025ModularPct'),
  track2V2EarnedGate28A3ArmMeldAtgAeDownsideModularPct: percent(rawScenarios?.track2V2EarnedGate28A3ArmMeldAtgAeDownsideModularPct ?? 65.48, 'portfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgAeDownsideModularPct'),
  track2V2EarnedGate28A3ArmMeldAtgAeDownsidePhi025Pct: percent(rawScenarios?.track2V2EarnedGate28A3ArmMeldAtgAeDownsidePhi025Pct ?? 68.48, 'portfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgAeDownsidePhi025Pct'),
  track2V2Staged5ArmZeroDrugModularPct: percent(rawScenarios?.track2V2Staged5ArmZeroDrugModularPct ?? 66.87, 'portfolioScenarios.track2V2Staged5ArmZeroDrugModularPct'),
  track2V2Staged5ArmZeroDrugLockedPct: percent(rawScenarios?.track2V2Staged5ArmZeroDrugLockedPct ?? 64.33, 'portfolioScenarios.track2V2Staged5ArmZeroDrugLockedPct'),
  track2V2Staged5ArmZeroDrugPhi025ModularPct: percent(rawScenarios?.track2V2Staged5ArmZeroDrugPhi025ModularPct ?? 69.94, 'portfolioScenarios.track2V2Staged5ArmZeroDrugPhi025ModularPct'),
  track2V2Staged4ArmNoXZeroDrugModularPct: percent(rawScenarios?.track2V2Staged4ArmNoXZeroDrugModularPct ?? 66.49, 'portfolioScenarios.track2V2Staged4ArmNoXZeroDrugModularPct'),
  track2V2Staged4ArmNoXZeroDrugLockedPct: percent(rawScenarios?.track2V2Staged4ArmNoXZeroDrugLockedPct ?? 63.13, 'portfolioScenarios.track2V2Staged4ArmNoXZeroDrugLockedPct'),
  track2V2Staged4ArmNoXZeroDrugPhi025ModularPct: percent(rawScenarios?.track2V2Staged4ArmNoXZeroDrugPhi025ModularPct ?? 69.33, 'portfolioScenarios.track2V2Staged4ArmNoXZeroDrugPhi025ModularPct'),
  track2V2Staged5ArmMeldAtgModularPct: percent(rawScenarios?.track2V2Staged5ArmMeldAtgModularPct ?? 69.72, 'portfolioScenarios.track2V2Staged5ArmMeldAtgModularPct'),
  track2V2Staged5ArmMeldAtgLockedPct: percent(rawScenarios?.track2V2Staged5ArmMeldAtgLockedPct ?? 67.28, 'portfolioScenarios.track2V2Staged5ArmMeldAtgLockedPct'),
  track2V2Staged5ArmMeldAtgPhi025ModularPct: percent(rawScenarios?.track2V2Staged5ArmMeldAtgPhi025ModularPct ?? 72.34, 'portfolioScenarios.track2V2Staged5ArmMeldAtgPhi025ModularPct'),
  track2V2Staged5ArmMeldAtgAeDownsideModularPct: percent(rawScenarios?.track2V2Staged5ArmMeldAtgAeDownsideModularPct ?? 67.20, 'portfolioScenarios.track2V2Staged5ArmMeldAtgAeDownsideModularPct'),
  track2V2Staged5ArmMeldAtgAeDownsidePhi025Pct: percent(rawScenarios?.track2V2Staged5ArmMeldAtgAeDownsidePhi025Pct ?? 69.99, 'portfolioScenarios.track2V2Staged5ArmMeldAtgAeDownsidePhi025Pct'),
  track2V2StagedGate28A5ArmZeroDrugModularPct: percent(rawScenarios?.track2V2StagedGate28A5ArmZeroDrugModularPct ?? 67.77, 'portfolioScenarios.track2V2StagedGate28A5ArmZeroDrugModularPct'),
  track2V2StagedGate28A5ArmZeroDrugLockedPct: percent(rawScenarios?.track2V2StagedGate28A5ArmZeroDrugLockedPct ?? 65.25, 'portfolioScenarios.track2V2StagedGate28A5ArmZeroDrugLockedPct'),
  track2V2StagedGate28A5ArmZeroDrugPhi025ModularPct: percent(rawScenarios?.track2V2StagedGate28A5ArmZeroDrugPhi025ModularPct ?? 70.92, 'portfolioScenarios.track2V2StagedGate28A5ArmZeroDrugPhi025ModularPct'),
  track2V2StagedGate28A5ArmMeldAtgModularPct: percent(rawScenarios?.track2V2StagedGate28A5ArmMeldAtgModularPct ?? 70.65, 'portfolioScenarios.track2V2StagedGate28A5ArmMeldAtgModularPct'),
  track2V2StagedGate28A5ArmMeldAtgLockedPct: percent(rawScenarios?.track2V2StagedGate28A5ArmMeldAtgLockedPct ?? 68.23, 'portfolioScenarios.track2V2StagedGate28A5ArmMeldAtgLockedPct'),
  track2V2StagedGate28A5ArmMeldAtgPhi025ModularPct: percent(rawScenarios?.track2V2StagedGate28A5ArmMeldAtgPhi025ModularPct ?? 73.34, 'portfolioScenarios.track2V2StagedGate28A5ArmMeldAtgPhi025ModularPct'),
  track2V2StagedGate28A5ArmMeldAtgAeDownsideModularPct: percent(rawScenarios?.track2V2StagedGate28A5ArmMeldAtgAeDownsideModularPct ?? 68.09, 'portfolioScenarios.track2V2StagedGate28A5ArmMeldAtgAeDownsideModularPct'),
  track2V2StagedGate28A5ArmMeldAtgAeDownsidePhi025Pct: percent(rawScenarios?.track2V2StagedGate28A5ArmMeldAtgAeDownsidePhi025Pct ?? 70.96, 'portfolioScenarios.track2V2StagedGate28A5ArmMeldAtgAeDownsidePhi025Pct'),
  open80Class0SixArmStrictModularPct: percent(rawScenarios?.open80Class0SixArmStrictModularPct, 'portfolioScenarios.open80Class0SixArmStrictModularPct'),
  open80Class0SixArmCentralModularPct: percent(rawScenarios?.open80Class0SixArmCentralModularPct, 'portfolioScenarios.open80Class0SixArmCentralModularPct'),
  open80Class0SixArmCentralLockedPct: percent(rawScenarios?.open80Class0SixArmCentralLockedPct, 'portfolioScenarios.open80Class0SixArmCentralLockedPct'),
  open80Class0SixArmCentralFlexWmPwPct: percent(rawScenarios?.open80Class0SixArmCentralFlexWmPwPct, 'portfolioScenarios.open80Class0SixArmCentralFlexWmPwPct'),
  open80Class0SixArmIndepSixHomeLockPct: percent(rawScenarios?.open80Class0SixArmIndepSixHomeLockPct, 'portfolioScenarios.open80Class0SixArmIndepSixHomeLockPct'),
  open80Class0SixArmFlexWmPwPct: percent(rawScenarios?.open80Class0SixArmFlexWmPwPct, 'portfolioScenarios.open80Class0SixArmFlexWmPwPct'),
  open80Class0SixArmSixHomePwCounterexamplePct: percent(rawScenarios?.open80Class0SixArmSixHomePwCounterexamplePct, 'portfolioScenarios.open80Class0SixArmSixHomePwCounterexamplePct'),
  open80Class0FiveArmGinsWithheldCentralModularPct: percent(rawScenarios?.open80Class0FiveArmGinsWithheldCentralModularPct, 'portfolioScenarios.open80Class0FiveArmGinsWithheldCentralModularPct'),
  open80Class0FiveArmGinsWithheldModularPct: percent(rawScenarios?.open80Class0FiveArmGinsWithheldModularPct, 'portfolioScenarios.open80Class0FiveArmGinsWithheldModularPct'),
  open80Class0FiveArmGinsWithheldLockedPct: percent(rawScenarios?.open80Class0FiveArmGinsWithheldLockedPct, 'portfolioScenarios.open80Class0FiveArmGinsWithheldLockedPct'),
  open80Class0NoAidLockLowPct: percent(rawScenarios?.open80Class0NoAidLockLowPct, 'portfolioScenarios.open80Class0NoAidLockLowPct'),
  open80Class0NoAidLockHighPct: percent(rawScenarios?.open80Class0NoAidLockHighPct, 'portfolioScenarios.open80Class0NoAidLockHighPct'),
  open80Class0StressLockFloorPct: percent(rawScenarios?.open80Class0StressLockFloorPct, 'portfolioScenarios.open80Class0StressLockFloorPct'),
  open80Class0UpliftTransferSharePct: percent(rawScenarios?.open80Class0UpliftTransferSharePct, 'portfolioScenarios.open80Class0UpliftTransferSharePct'),
  open80Class0Literal90UpliftLockPct: percent(rawScenarios?.open80Class0Literal90UpliftLockPct, 'portfolioScenarios.open80Class0Literal90UpliftLockPct'),
  open80Class0Gy043Live80LockPct: percent(rawScenarios?.open80Class0Gy043Live80LockPct, 'portfolioScenarios.open80Class0Gy043Live80LockPct'),
  primaryOpenPathwayZeroLifelongIsPct: percent(rawScenarios?.primaryOpenPathwayZeroLifelongIsPct, 'portfolioScenarios.primaryOpenPathwayZeroLifelongIsPct'),
  primaryOpenPathwayExOpenGPct: percent(rawScenarios?.primaryOpenPathwayExOpenGPct, 'portfolioScenarios.primaryOpenPathwayExOpenGPct'),
  primaryOpenPathwayZeroLifelongIsZeroBackupPct: percent(rawScenarios?.primaryOpenPathwayZeroLifelongIsZeroBackupPct, 'portfolioScenarios.primaryOpenPathwayZeroLifelongIsZeroBackupPct'),
  primaryOpenPathwayZeroLifelongIsFloorAdjustedPct: percent(rawScenarios?.primaryOpenPathwayZeroLifelongIsFloorAdjustedPct, 'portfolioScenarios.primaryOpenPathwayZeroLifelongIsFloorAdjustedPct'),
  zeroDrugFoundationFourDesignUnchangedIip85Pct: percent(rawScenarios?.zeroDrugFoundationFourDesignUnchangedIip85Pct, 'portfolioScenarios.zeroDrugFoundationFourDesignUnchangedIip85Pct'),
  zeroDrugFoundationFourDesignUnchangedStricterPct: percent(rawScenarios?.zeroDrugFoundationFourDesignUnchangedStricterPct, 'portfolioScenarios.zeroDrugFoundationFourDesignUnchangedStricterPct'),
  zeroDrugFoundationNineEdgeUnchangedIip85Pct: percent(rawScenarios?.zeroDrugFoundationNineEdgeUnchangedIip85Pct, 'portfolioScenarios.zeroDrugFoundationNineEdgeUnchangedIip85Pct'),
  zeroDrugFoundationNineEdgeUnchangedStricterPct: percent(rawScenarios?.zeroDrugFoundationNineEdgeUnchangedStricterPct, 'portfolioScenarios.zeroDrugFoundationNineEdgeUnchangedStricterPct'),
  zeroDrugFoundationStagedConservativePct: percent(rawScenarios?.zeroDrugFoundationStagedConservativePct, 'portfolioScenarios.zeroDrugFoundationStagedConservativePct'),
  zeroDrugFoundationStagedUpsidePct: percent(rawScenarios?.zeroDrugFoundationStagedUpsidePct, 'portfolioScenarios.zeroDrugFoundationStagedUpsidePct'),
};

export const oddsGates: OddsGate[] = data.gates.map((g, i) => {
  const where = `gates[${i}]`;
  if (!KINDS.includes(g.badgeKind)) throw new Error(`success-probability.json: ${where}.badgeKind must be one of ${KINDS.join(', ')}.`);
  const followUp = (g as { followUpPmid?: unknown }).followUpPmid;
  return {
    id: words(g.id, `${where}.id`),
    number: i + 1,
    title: words(g.title, `${where}.title`),
    singleArmPct: percent(g.singleArmPct, `${where}.singleArmPct`),
    designBPct: percent(g.designBPct, `${where}.designBPct`),
    designXPct: percent(g.designXPct, `${where}.designXPct`),
    designYPct: percent((g as { designYPct?: unknown }).designYPct ?? g.designXPct, `${where}.designYPct`),
    designD1Pct: percent((g as { designD1Pct?: unknown }).designD1Pct ?? g.singleArmPct, `${where}.designD1Pct`),
    designZPct: percent((g as { designZPct?: unknown }).designZPct ?? g.designXPct, `${where}.designZPct`),
    threeArmPct: percent(g.threeArmPct, `${where}.threeArmPct`),
    badge: words(g.badge, `${where}.badge`),
    badgeKind: g.badgeKind as OddsKind,
    plain: words(g.plain, `${where}.plain`),
    evidence: words(g.evidence, `${where}.evidence`),
    pmid: words(g.pmid, `${where}.pmid`, false),
    followUpPmid: followUp === undefined ? '' : words(followUp, `${where}.followUpPmid`, false),
    next: words(g.next, `${where}.next`, false),
  };
});

/** Multiplies percentages (each 0 to 100) and returns a percentage: 88 and 50 make 44. */
export const combine = (values: number[]): number => values.reduce((total, v) => (total * v) / 100, 100);

/** All four hurdles cleared by Design A on its own. */
export const oddsSingle: number = combine(oddsGates.map((g) => g.singleArmPct));
export const oddsDesignA: number = oddsSingle;
/** All four hurdles cleared by Design B on its own. */
export const oddsDesignB: number = combine(oddsGates.map((g) => g.designBPct));
/** All four hurdles cleared by Design X on its own. */
export const oddsDesignX: number = combine(oddsGates.map((g) => g.designXPct));
/** All four hurdles cleared by staged Mode-B Design Y-FullStack v2 @ Route 3P on its own (W_U3). */
export const oddsDesignY: number = combine(oddsGates.map((g) => g.designYPct));
/** All four hurdles cleared by staged Mode-B autologous D1b-Auto-C v2 @ Route 3P on its own (W_U3). */
export const oddsDesignD1: number = combine(oddsGates.map((g) => g.designD1Pct));
/** All four hurdles cleared by staged Wave-6 Arm Z-EnSC @ Route 3P baseline (pre-Foundry v2.0 / Route 4). */
export const oddsDesignZ: number = combine(oddsGates.map((g) => g.designZPct));
/** Historical three-slot approximation. Use sharedAxModularPct and sharedAxLockedPct for the two-route baseline. */
export const oddsThree: number = combine(oddsGates.map((g) => g.threeArmPct));

/** The way a combined figure is shown: a whole number, never a false decimal. */
export const wholePercent = (value: number): number => Math.round(value);
