/**
 * Pure TypeScript semiconductor physics, CMOS inverter, fabrication process,
 * and digital logic evaluation engine for IC Physics Lab.
 *
 * Units are explicitly annotated on every field so UI plots, canvas animations,
 * and unit tests share one physically consistent source of truth.
 */

export type SemiconductorMaterial = "Si" | "Ge";
export type EtchMode = "RIE" | "WET";
export type LithoNode = "DUV_193" | "EUV_13_5";
export type CircuitId =
  | "AND"
  | "OR"
  | "XOR"
  | "NAND"
  | "HALF_ADDER"
  | "FULL_ADDER"
  | "MUX_2TO1"
  | "SR_LATCH";

// Physical constants
const Q_CHARGE = 1.602176634e-19; // C
const K_BOLTZMANN = 1.380649e-23; // J/K
const EPSILON_0 = 8.8541878128e-14; // F/cm

export interface MaterialSpec {
  id: SemiconductorMaterial;
  name: string;
  symbol: string;
  bandgap300K: number; // eV
  varshniAlpha: number; // eV/K
  varshniBeta: number; // K
  relativePermittivity: number;
  builtInBase: number; // V at 300 K
  isRef300K: number; // mA (visualized normalized reference scale)
  breakdownVoltage: number; // V (negative magnitude)
  idealityFactor: number;
  kneeVoltage: number; // V typical turn-on
  accentColor: string;
}

export const MATERIALS: Record<SemiconductorMaterial, MaterialSpec> = {
  Si: {
    id: "Si",
    name: "Silicon",
    symbol: "Si",
    bandgap300K: 1.12,
    varshniAlpha: 4.73e-4,
    varshniBeta: 636,
    relativePermittivity: 11.7,
    builtInBase: 0.72,
    isRef300K: 1.5e-11,
    breakdownVoltage: 5.2,
    idealityFactor: 1.18,
    kneeVoltage: 0.65,
    accentColor: "#f97316",
  },
  Ge: {
    id: "Ge",
    name: "Germanium",
    symbol: "Ge",
    bandgap300K: 0.66,
    varshniAlpha: 4.77e-4,
    varshniBeta: 235,
    relativePermittivity: 16.0,
    builtInBase: 0.34,
    isRef300K: 2.0e-5,
    breakdownVoltage: 4.3,
    idealityFactor: 1.08,
    kneeVoltage: 0.3,
    accentColor: "#38bdf8",
  },
};

export interface PnJunctionInput {
  material: SemiconductorMaterial;
  biasV: number; // -5.0 .. +1.0 V
  temperatureK: number; // 250 .. 400 K
}

export interface PnJunctionResult {
  material: SemiconductorMaterial;
  biasV: number;
  temperatureK: number;
  bandgapEv: number;
  thermalVoltageMv: number; // kT/q in mV
  builtInPotentialV: number; // V_bi adjusted for temperature
  barrierHeightV: number; // V_bi - V_bias (clamped >= 0.03 V)
  saturationCurrentMa: number; // I_s(T) in mA
  currentMa: number; // Shockley + soft breakdown current in mA (clamped for display)
  depletionWidthNm: number; // W(V) in nm (realistic doped Si/Ge junction ~10^16 cm^-3)
  electricFieldKvCm: number; // Peak E-field in kV/cm
  regime: "forward_conducting" | "forward_subthreshold" | "equilibrium" | "reverse_blocking" | "reverse_breakdown";
  regimeLabel: string;
  carrierDriftVelocityNorm: number; // -1..+1 normalized animation driver
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function computeBandgapEv(material: SemiconductorMaterial, temperatureK: number): number {
  const m = MATERIALS[material];
  const t = clamp(temperatureK, 200, 500);
  // Varshni empirical law normalized so Eg(300K) equals exact reference value
  const eg0 = m.bandgap300K + (m.varshniAlpha * 300 * 300) / (300 + m.varshniBeta);
  return eg0 - (m.varshniAlpha * t * t) / (t + m.varshniBeta);
}

/**
 * Computes physically grounded PN junction metrics using the Shockley diode equation,
 * abrupt-junction depletion width formula, and Varshni temperature scaling.
 */
export function computePnJunction(input: PnJunctionInput): PnJunctionResult {
  const m = MATERIALS[input.material];
  const biasV = clamp(input.biasV, -5.0, 1.0);
  const T = clamp(input.temperatureK, 250, 400);

  const vtV = (K_BOLTZMANN * T) / Q_CHARGE; // ~0.02585 V at 300 K
  const egEv = computeBandgapEv(input.material, T);

  // Built-in potential drops roughly -2 mV/K as intrinsic carrier concentration rises
  const builtInPotentialV = clamp(m.builtInBase - 0.002 * (T - 300), 0.12, 0.95);
  const barrierHeightV = Math.max(0.03, builtInPotentialV - biasV);

  // Temperature-scaled saturation current: I_s ~ T^3 * exp(-Eg / kT)
  const eg300 = m.bandgap300K;
  const expo = eg300 / ((K_BOLTZMANN * 300) / Q_CHARGE) - egEv / vtV;
  const tempRatio = Math.pow(T / 300, 3) * Math.exp(clamp(expo, -20, 20));
  const saturationCurrentMa = m.isRef300K * tempRatio;

  // Shockley diode current with series resistance soft limiting for realistic forward display
  const rawExpArg = biasV / (m.idealityFactor * vtV);
  const shockleyIdeal = saturationCurrentMa * (Math.exp(clamp(rawExpArg, -60, 42)) - 1);

  // Series resistance smooth compression above knee so current stays legible on chart (0..55 mA)
  let currentMa = shockleyIdeal;
  if (biasV > 0) {
    const rSeriesOhm = input.material === "Si" ? 12 : 10;
    // Newton-like soft compression above 1 mA while preserving exact monotonicity
    const vOver = Math.max(0, biasV - m.kneeVoltage);
    if (shockleyIdeal > 1.2) {
      const approxLimit = (vOver / rSeriesOhm) * 1000 + 2.5 + Math.log1p(shockleyIdeal) * 0.6;
      currentMa = Math.min(shockleyIdeal, Math.max(1.2, approxLimit));
      // Blend slightly higher so curve smoothly bends upward up to ~50 mA
      currentMa = clamp(1.2 + 48 * (1 - Math.exp(-Math.max(0, shockleyIdeal - 1.2) / 30)) + vOver * 18, 0, 58);
    }
  }

  // Soft Zener/Avalanche reverse breakdown near -breakdownVoltage
  if (biasV < -m.breakdownVoltage + 0.65) {
    const excess = -(biasV + m.breakdownVoltage - 0.65);
    const breakdownMa = 0.08 * (Math.exp(clamp(excess * 4.4, 0, 7)) - 1);
    currentMa -= Math.min(48, breakdownMa);
  }

  // Abrupt junction depletion width: W = sqrt((2 * eps / q) * ((Na+Nd)/(Na*Nd)) * V_eff)
  const na = 1e16; // cm^-3
  const nd = 1.5e16; // cm^-3
  const eps = m.relativePermittivity * EPSILON_0;
  const wCm = Math.sqrt(((2 * eps) / Q_CHARGE) * ((na + nd) / (na * nd)) * barrierHeightV);
  const depletionWidthNm = Math.round(wCm * 1e7); // cm -> nm

  // Peak electric field E_max = 2 * V_eff / W
  const electricFieldKvCm = (2 * barrierHeightV) / wCm / 1000;

  let regime: PnJunctionResult["regime"];
  let regimeLabel: string;
  let carrierDriftVelocityNorm: number;

  if (Math.abs(biasV) < 0.03) {
    regime = "equilibrium";
    regimeLabel = "热平衡 (Equilibrium)";
    carrierDriftVelocityNorm = 0;
  } else if (biasV > 0 && biasV >= m.kneeVoltage - 0.08) {
    regime = "forward_conducting";
    regimeLabel = "正向导通 (Forward Conducting)";
    carrierDriftVelocityNorm = clamp((biasV - m.kneeVoltage + 0.25) / 0.6, 0.35, 1.0);
  } else if (biasV > 0) {
    regime = "forward_subthreshold";
    regimeLabel = "正向微弱注入 (Subthreshold)";
    carrierDriftVelocityNorm = clamp((biasV / m.kneeVoltage) * 0.28, 0.05, 0.28);
  } else if (biasV <= -m.breakdownVoltage + 0.2) {
    regime = "reverse_breakdown";
    regimeLabel = "反向击穿 (Breakdown)";
    carrierDriftVelocityNorm = -clamp(0.45 + Math.abs(currentMa) / 55, 0.45, 1.0);
  } else {
    regime = "reverse_blocking";
    regimeLabel = "反向截止 (Reverse Blocking)";
    carrierDriftVelocityNorm = -clamp(Math.abs(biasV) / 5.0 * 0.12, 0.02, 0.12);
  }

  return {
    material: input.material,
    biasV,
    temperatureK: T,
    bandgapEv: Number(egEv.toFixed(4)),
    thermalVoltageMv: Number((vtV * 1000).toFixed(2)),
    builtInPotentialV: Number(builtInPotentialV.toFixed(3)),
    barrierHeightV: Number(barrierHeightV.toFixed(3)),
    saturationCurrentMa,
    currentMa: Number(currentMa.toFixed(4)),
    depletionWidthNm,
    electricFieldKvCm: Number(electricFieldKvCm.toFixed(1)),
    regime,
    regimeLabel,
    carrierDriftVelocityNorm,
  };
}

export function sweepPnCurve(
  material: SemiconductorMaterial,
  temperatureK: number,
  steps = 120
): Array<{ v: number; i: number }> {
  const pts: Array<{ v: number; i: number }> = [];
  for (let idx = 0; idx <= steps; idx++) {
    const v = -5.0 + (6.0 * idx) / steps;
    const res = computePnJunction({ material, biasV: v, temperatureK });
    pts.push({ v: Number(v.toFixed(3)), i: res.currentMa });
  }
  return pts;
}

// ============================================================================
// CMOS Inverter (PMOS + NMOS Complementary Pair)
// ============================================================================

export type MosRegion = "cutoff" | "linear" | "saturation";

export interface CmosInverterInput {
  vinV: number; // 0 .. vddV
  vddV?: number; // default 1.8 V
  vthN?: number; // default 0.45 V
  vthP?: number; // default 0.45 V (magnitude |V_thp|)
  betaRatio?: number; // k_p / k_n (default 1.0 matched)
}

export interface CmosInverterResult {
  vinV: number;
  vddV: number;
  voutV: number;
  iddUa: number; // Shoot-through static/crowbar current in µA
  powerUw: number; // Instantaneous P = VDD * IDD in µW
  nmosRegion: MosRegion;
  pmosRegion: MosRegion;
  nmosChannelStrength: number; // 0..1 visual intensity
  pmosChannelStrength: number; // 0..1 visual intensity
  switchingThresholdV: number; // V_M
  logicState: "HIGH" | "TRANSITION" | "LOW";
}

function nmosIdNorm(vgs: number, vds: number, vth: number, lambda = 0.04): number {
  if (vgs <= vth) return 0;
  const vov = vgs - vth;
  if (vds < vov) {
    return (vov * vds - 0.5 * vds * vds) * (1 + lambda * vds);
  }
  return 0.5 * vov * vov * (1 + lambda * vds);
}

/**
 * Solves KCL (I_dn(Vin, Vout) == I_dp(Vin, Vout)) via bisection so the
 * Voltage Transfer Characteristic (VTC) and crowbar I_DD peak match true
 * complementary Shichman-Hodges MOSFET behavior.
 */
export function computeCmosInverter(input: CmosInverterInput): CmosInverterResult {
  const vddV = input.vddV ?? 1.8;
  const vthN = input.vthN ?? 0.45;
  const vthP = input.vthP ?? 0.45;
  const betaRatio = input.betaRatio ?? 1.0; // k_p / k_n
  const vinV = clamp(input.vinV, 0, vddV);
  const kN_uA = 420; // µA/V^2 normalized reference transconductance

  // Tiny leakage floor so static power is physically realistic (>0, ~nA)
  const iLeak = 0.04; // µA

  const vsg = vddV - vinV;
  const nmosOn = vinV > vthN;
  const pmosOn = vsg > vthP;

  let voutV: number;
  let iddUa: number;

  if (!nmosOn && pmosOn) {
    voutV = vddV;
    iddUa = iLeak;
  } else if (nmosOn && !pmosOn) {
    voutV = 0;
    iddUa = iLeak;
  } else if (!nmosOn && !pmosOn) {
    voutV = vddV / 2;
    iddUa = iLeak;
  } else {
    // Both on -> solve I_dn(vout) - I_dp(vout) = 0 with bisection on [0, vddV]
    let lo = 0;
    let hi = vddV;
    for (let iter = 0; iter < 42; iter++) {
      const mid = 0.5 * (lo + hi);
      const idN = kN_uA * nmosIdNorm(vinV, mid, vthN);
      const idP = kN_uA * betaRatio * nmosIdNorm(vsg, vddV - mid, vthP);
      if (idN > idP) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    voutV = 0.5 * (lo + hi);
    const idN = kN_uA * nmosIdNorm(vinV, voutV, vthN);
    const idP = kN_uA * betaRatio * nmosIdNorm(vsg, vddV - voutV, vthP);
    iddUa = Math.max(iLeak, 0.5 * (idN + idP));
  }

  const nmosRegion: MosRegion = !nmosOn
    ? "cutoff"
    : voutV < vinV - vthN
      ? "linear"
      : "saturation";

  const vsd = vddV - voutV;
  const pmosRegion: MosRegion = !pmosOn
    ? "cutoff"
    : vsd < vsg - vthP
      ? "linear"
      : "saturation";

  const vovN = Math.max(0, vinV - vthN);
  const vovP = Math.max(0, vsg - vthP);
  const maxVov = Math.max(0.1, vddV - vthN);

  const rootRatio = Math.sqrt(betaRatio);
  const switchingThresholdV = (vthN + rootRatio * (vddV - vthP)) / (1 + rootRatio);

  const logicState: CmosInverterResult["logicState"] =
    voutV > vddV * 0.72 ? "HIGH" : voutV < vddV * 0.28 ? "LOW" : "TRANSITION";

  return {
    vinV: Number(vinV.toFixed(3)),
    vddV,
    voutV: Number(voutV.toFixed(3)),
    iddUa: Number(iddUa.toFixed(2)),
    powerUw: Number((vddV * iddUa).toFixed(2)),
    nmosRegion,
    pmosRegion,
    nmosChannelStrength: clamp(vovN / maxVov, 0, 1),
    pmosChannelStrength: clamp(vovP / maxVov, 0, 1),
    switchingThresholdV: Number(switchingThresholdV.toFixed(3)),
    logicState,
  };
}

export function sweepCmosVtc(
  vddV = 1.8,
  betaRatio = 1.0,
  steps = 90
): Array<{ vin: number; vout: number; idd: number }> {
  const out: Array<{ vin: number; vout: number; idd: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const vin = (vddV * i) / steps;
    const res = computeCmosInverter({ vinV: vin, vddV, betaRatio });
    out.push({ vin: res.vinV, vout: res.voutV, idd: res.iddUa });
  }
  return out;
}

// ============================================================================
// 8-Step CMOS Wafer Fabrication Process Catalog
// ============================================================================

export interface FabricationStepSpec {
  step: number; // 1..8
  code: string;
  titleZh: string;
  titleEn: string;
  tempOrEnergy: string;
  thicknessLabel: string;
  equipment: string;
  summary: string;
  keyInsight: string;
  layerTag: string;
}

export const FABRICATION_STEPS: FabricationStepSpec[] = [
  {
    step: 1,
    code: "OX",
    titleZh: "P 型衬底与热氧化",
    titleEn: "P-Si Substrate & Thermal Oxidation",
    tempOrEnergy: "900–1050 °C (O₂ / H₂O)",
    thicknessLabel: "SiO₂ ~ 20–50 nm",
    equipment: "卧式/立式扩散炉 (Oxidation Furnace)",
    summary: "在单晶 P-Si 硅片表面高温生长致密均匀的二氧化硅 (SiO₂) 绝缘/掩蔽层，用于隔绝污染并保护硅晶格。",
    keyInsight: "Si + O₂ → SiO₂：消耗约 44% 原硅厚度，形成高质量 Si/SiO₂ 界面。",
    layerTag: "SiO₂ 氧化层",
  },
  {
    step: 2,
    code: "PR",
    titleZh: "旋涂光刻胶与前烘",
    titleEn: "Photoresist Spin-Coating & Soft Bake",
    tempOrEnergy: "3000 rpm · 95 °C",
    thicknessLabel: "PR ~ 120–300 nm",
    equipment: "涂胶显影机 (Track / Spinner)",
    summary: "在晶圆中心滴加光刻胶并高速旋转，借离心力铺展为纳米级平整薄膜，随后软烘蒸发溶剂并提升附着力。",
    keyInsight: "正胶曝光区域在显影液中溶解，负胶反之；先进节点普遍使用化学放大正胶。",
    layerTag: "Photoresist",
  },
  {
    step: 3,
    code: "LITHO",
    titleZh: "掩模曝光与显影",
    titleEn: "Photolithography & Development",
    tempOrEnergy: "DUV 193 nm / EUV 13.5 nm",
    thicknessLabel: "CD 分辨率取决于 λ/NA",
    equipment: "浸没式 DUV / EUV 光刻机",
    summary: "透过光掩模版将纳米级电路图形缩小投影到光刻胶上，经显影后露出待刻蚀或待掺杂窗口。",
    keyInsight: "瑞利判据 CD = k₁ · λ / NA；波长越短（193 nm → 13.5 nm），特征尺寸越小。",
    layerTag: "图形化窗口",
  },
  {
    step: 4,
    code: "ETCH",
    titleZh: "刻蚀打开窗口",
    titleEn: "Etching (Dry RIE vs Wet)",
    tempOrEnergy: "Plasma RF / HF 溶液",
    thicknessLabel: "SiO₂ 窗口精确开孔",
    equipment: "反应离子刻蚀机 (RIE) / 湿法槽",
    summary: "利用等离子体轰击（干法 RIE）或化学腐蚀（湿法）移除暴露处的 SiO₂，将光刻胶图形忠实转移到氧化层。",
    keyInsight: "干法 RIE 具各向异性，侧壁陡直无钻蚀；湿法腐蚀成本低但呈各向同性底切。",
    layerTag: "刻蚀开窗",
  },
  {
    step: 5,
    code: "IMP",
    titleZh: "离子注入形成源/漏",
    titleEn: "Ion Implantation (n+ S/D)",
    tempOrEnergy: "As⁺ / P⁺ · 30–80 keV",
    thicknessLabel: "结深 xj ~ 40–90 nm",
    equipment: "中高束流离子注入机",
    summary: "将高能磷/砷 (n 型) 离子加速注入裸露的 P-Si 窗口，精确控制剂量与能量形成 MOSFET 的源极与漏极。",
    keyInsight: "注入精度远高于热扩散，但会轰击硅晶格产生缺陷，必须经后续退火修复。",
    layerTag: "n+ 源漏区",
  },
  {
    step: 6,
    code: "RTA",
    titleZh: "快速热退火激活",
    titleEn: "Rapid Thermal Annealing (RTA)",
    tempOrEnergy: "1000–1080 °C · 1–5 s",
    thicknessLabel: "激活率 > 90%",
    equipment: "快速热处理炉 (RTP)",
    summary: "在极短时间内将晶圆升温至千度以上，修复离子注入造成的晶格损伤，并让杂质原子进入晶格替位实现电学激活。",
    keyInsight: "短脉冲升温可同时兼顾高激活率与抑制杂质横向热扩散（保持浅结）。",
    layerTag: "晶格修复",
  },
  {
    step: 7,
    code: "CU",
    titleZh: "大马士革铜互连填充",
    titleEn: "Cu Dual-Damascene Metallization",
    tempOrEnergy: "PVD 种子层 + ECD 电镀",
    thicknessLabel: "Cu 金属布线 + TaN 阻挡层",
    equipment: "PVD / 铜电镀槽 (ECD)",
    summary: "沉积介质并刻蚀沟槽后，先铺设 TaN/Ta 阻挡层防止铜原子扩散毒化硅衬底，再通过电镀填满铜互连线。",
    keyInsight: "铜电阻率比铝低约 40% 且抗电迁移更强，但难以干法刻蚀，故采用大马士革工艺。",
    layerTag: "Cu 铜互连",
  },
  {
    step: 8,
    code: "CMP",
    titleZh: "化学机械平坦化",
    titleEn: "Chemical Mechanical Planarization",
    tempOrEnergy: "研磨液 + 旋转抛光垫",
    thicknessLabel: "全局平坦度 < 1 nm",
    equipment: "CMP 抛光机",
    summary: "结合化学腐蚀与机械研磨去除表面多余铜层与台阶起伏，为下一层光刻提供镜面级焦深窗口并完成芯片互连。",
    keyInsight: "没有 CMP 就无法突破多层铜互连（10–15 层金属）与亚微米光刻焦深极限。",
    layerTag: "镜面平坦化",
  },
];

// ============================================================================
// Digital Logic Gates & Combinational/Sequential Building Blocks
// ============================================================================

export interface CircuitSpec {
  id: CircuitId;
  nameZh: string;
  nameEn: string;
  inputs: string[];
  outputs: string[];
  formula: string;
  description: string;
  category: "Basic Gate" | "Arithmetic" | "Routing" | "Sequential";
}

export const CIRCUITS: CircuitSpec[] = [
  {
    id: "AND",
    nameZh: "与门 (AND)",
    nameEn: "AND Gate",
    inputs: ["A", "B"],
    outputs: ["Y"],
    formula: "Y = A · B",
    description: "仅当所有输入均为高电平 (1) 时输出 1。",
    category: "Basic Gate",
  },
  {
    id: "OR",
    nameZh: "或门 (OR)",
    nameEn: "OR Gate",
    inputs: ["A", "B"],
    outputs: ["Y"],
    formula: "Y = A + B",
    description: "只要任意一个输入为高电平 (1)，输出即为 1。",
    category: "Basic Gate",
  },
  {
    id: "NAND",
    nameZh: "与非门 (NAND)",
    nameEn: "NAND Gate",
    inputs: ["A", "B"],
    outputs: ["Y"],
    formula: "Y = ¬(A · B)",
    description: "CMOS 面积最小、速度最快的基础万能逻辑门。",
    category: "Basic Gate",
  },
  {
    id: "XOR",
    nameZh: "异或门 (XOR)",
    nameEn: "XOR Gate",
    inputs: ["A", "B"],
    outputs: ["Y"],
    formula: "Y = A ⊕ B",
    description: "两输入相异时输出 1，是二进制加法的求和核心。",
    category: "Basic Gate",
  },
  {
    id: "HALF_ADDER",
    nameZh: "半加器 (Half Adder)",
    nameEn: "Half Adder",
    inputs: ["A", "B"],
    outputs: ["S", "Cout"],
    formula: "S = A ⊕ B,  Cout = A · B",
    description: "执行两位二进制相加，输出本位和 S 与进位 Cout。",
    category: "Arithmetic",
  },
  {
    id: "FULL_ADDER",
    nameZh: "全加器 (Full Adder)",
    nameEn: "Full Adder",
    inputs: ["A", "B", "Cin"],
    outputs: ["S", "Cout"],
    formula: "S = A ⊕ B ⊕ Cin,  Cout = (A·B) + (Cin·(A⊕B))",
    description: "接收低位进位 Cin 的三位相加器，ALU 算术单元的基本积木。",
    category: "Arithmetic",
  },
  {
    id: "MUX_2TO1",
    nameZh: "2选1 多路选择器",
    nameEn: "2-to-1 Multiplexer",
    inputs: ["D0", "D1", "Sel"],
    outputs: ["Y"],
    formula: "Y = (¬Sel · D0) + (Sel · D1)",
    description: "由选择端 Sel 决定将 D0 或 D1 的信号路由至输出 Y。",
    category: "Routing",
  },
  {
    id: "SR_LATCH",
    nameZh: "SR 锁存器 (或非)",
    nameEn: "NOR SR Latch",
    inputs: ["S", "R"],
    outputs: ["Q", "Qn"],
    formula: "Qnext = ¬(R + Qn),  Qn = ¬(S + Q)",
    description: "最简单的 1-bit 双稳态记忆单元；S=1, R=1 为禁用态。",
    category: "Sequential",
  },
];

export interface CircuitEvaluation {
  outputs: Record<string, 0 | 1>;
  warning?: string;
}

export function evaluateCircuit(
  circuitId: CircuitId,
  inputs: Record<string, 0 | 1>,
  prevQ: 0 | 1 = 0
): CircuitEvaluation {
  const b = (k: string): 0 | 1 => (inputs[k] ? 1 : 0);

  switch (circuitId) {
    case "AND":
      return { outputs: { Y: b("A") & b("B") ? 1 : 0 } };
    case "OR":
      return { outputs: { Y: b("A") | b("B") ? 1 : 0 } };
    case "NAND":
      return { outputs: { Y: b("A") & b("B") ? 0 : 1 } };
    case "XOR":
      return { outputs: { Y: (b("A") ^ b("B")) as 0 | 1 } };
    case "HALF_ADDER": {
      const a = b("A");
      const bb = b("B");
      return {
        outputs: {
          S: (a ^ bb) as 0 | 1,
          Cout: (a & bb) as 0 | 1,
        },
      };
    }
    case "FULL_ADDER": {
      const a = b("A");
      const bb = b("B");
      const cin = b("Cin");
      const axorb = a ^ bb;
      return {
        outputs: {
          S: (axorb ^ cin) as 0 | 1,
          Cout: ((a & bb) | (cin & axorb)) as 0 | 1,
        },
      };
    }
    case "MUX_2TO1": {
      const sel = b("Sel");
      return { outputs: { Y: sel ? b("D1") : b("D0") } };
    }
    case "SR_LATCH": {
      const s = b("S");
      const r = b("R");
      if (s === 1 && r === 1) {
        return {
          outputs: { Q: 0, Qn: 0 },
          warning: "禁用态 (Forbidden: S=1, R=1 会破坏互补输出)",
        };
      }
      if (s === 1 && r === 0) return { outputs: { Q: 1, Qn: 0 } };
      if (s === 0 && r === 1) return { outputs: { Q: 0, Qn: 1 } };
      return { outputs: { Q: prevQ, Qn: prevQ ? 0 : 1 } };
    }
  }
}

export interface TruthTableRow {
  inputs: Record<string, 0 | 1>;
  outputs: Record<string, 0 | 1>;
  note?: string;
}

export function generateTruthTable(circuitId: CircuitId): TruthTableRow[] {
  const spec = CIRCUITS.find((c) => c.id === circuitId);
  if (!spec) return [];

  const n = spec.inputs.length;
  const total = 1 << n;
  const rows: TruthTableRow[] = [];

  for (let mask = 0; mask < total; mask++) {
    const inp: Record<string, 0 | 1> = {};
    for (let bit = 0; bit < n; bit++) {
      inp[spec.inputs[bit]] = ((mask >> (n - 1 - bit)) & 1) as 0 | 1;
    }
    const ev = evaluateCircuit(circuitId, inp, 0);
    let note: string | undefined;
    if (circuitId === "SR_LATCH") {
      const s = inp.S;
      const r = inp.R;
      note =
        s === 0 && r === 0
          ? "保持 Qprev"
          : s === 1 && r === 0
            ? "置位 Set"
            : s === 0 && r === 1
              ? "复位 Reset"
              : "禁用态";
    }
    rows.push({ inputs: inp, outputs: ev.outputs, note });
  }
  return rows;
}


// ============================================================================
// MOSFET Channel Pinch-Off & Output Family Engine (v2.0)
// ============================================================================

export type MosfetType = "NMOS" | "PMOS";

export interface MosfetOperatingInput {
  type: MosfetType;
  vgsV: number; // magnitude 0..3.0 V
  vdsV: number; // magnitude 0..3.0 V
  vthV?: number; // default 0.55 V
  wOverL?: number; // aspect ratio 1..16 (default 4)
  lambda?: number; // channel-length modulation 1/V (default 0.06)
}

export interface MosfetOperatingResult {
  type: MosfetType;
  vgsV: number;
  vdsV: number;
  vthV: number;
  wOverL: number;
  vovV: number; // overdrive voltage max(0, vgs - vth)
  vdsSatV: number; // saturation boundary
  region: MosRegion;
  regionLabel: string;
  pinchedOff: boolean;
  idMa: number; // drain current in mA
  gmMs: number; // transconductance in mS
  powerMw: number; // instantaneous power in mW
}

const KP_NMOS_MA_V2 = 0.28; // mA / V^2 (realistic compact lab reference)
const KP_PMOS_MA_V2 = 0.14; // hole mobility ~ 0.5x electron mobility

export function computeMosfetOperatingPoint(input: MosfetOperatingInput): MosfetOperatingResult {
  const type = input.type;
  const vgsV = clamp(input.vgsV, 0, 3.0);
  const vdsV = clamp(input.vdsV, 0, 3.0);
  const vthV = clamp(input.vthV ?? 0.55, 0.2, 1.5);
  const wOverL = clamp(input.wOverL ?? 4, 1, 16);
  const lambda = clamp(input.lambda ?? 0.06, 0, 0.2);

  const kp = type === "NMOS" ? KP_NMOS_MA_V2 : KP_PMOS_MA_V2;
  const k = kp * wOverL;
  const vovV = Math.max(0, vgsV - vthV);
  const vdsSatV = vovV;

  let region: MosRegion;
  let regionLabel: string;
  let idMa: number;
  let gmMs: number;
  let pinchedOff: boolean;

  if (vovV <= 0.001) {
    region = "cutoff";
    regionLabel = "截止区 (Cutoff)";
    idMa = 0;
    gmMs = 0;
    pinchedOff = false;
  } else if (vdsV < vovV) {
    region = "linear";
    regionLabel = "线性区 / 三极管区 (Linear)";
    idMa = k * (vovV * vdsV - 0.5 * vdsV * vdsV) * (1 + lambda * vdsV);
    gmMs = k * vdsV * (1 + lambda * vdsV);
    pinchedOff = false;
  } else {
    region = "saturation";
    regionLabel = "饱和区 / 夹断区 (Saturation)";
    idMa = 0.5 * k * vovV * vovV * (1 + lambda * vdsV);
    gmMs = k * vovV * (1 + lambda * vdsV);
    pinchedOff = true;
  }

  return {
    type,
    vgsV: Number(vgsV.toFixed(3)),
    vdsV: Number(vdsV.toFixed(3)),
    vthV: Number(vthV.toFixed(3)),
    wOverL: Number(wOverL.toFixed(2)),
    vovV: Number(vovV.toFixed(3)),
    vdsSatV: Number(vdsSatV.toFixed(3)),
    region,
    regionLabel,
    pinchedOff,
    idMa: Number(idMa.toFixed(4)),
    gmMs: Number(gmMs.toFixed(4)),
    powerMw: Number((idMa * vdsV).toFixed(4)),
  };
}

export function sweepMosfetFamily(params: {
  type: MosfetType;
  vthV?: number;
  wOverL?: number;
  lambda?: number;
  vgsList?: number[];
  steps?: number;
}): Array<{ vgs: number; points: Array<{ vds: number; id: number }> }> {
  const vgsList = params.vgsList ?? [0.8, 1.2, 1.6, 2.0, 2.4];
  const steps = params.steps ?? 60;
  return vgsList.map((vgs) => {
    const points: Array<{ vds: number; id: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const vds = (3.0 * i) / steps;
      const op = computeMosfetOperatingPoint({
        type: params.type,
        vgsV: vgs,
        vdsV: vds,
        vthV: params.vthV,
        wOverL: params.wOverL,
        lambda: params.lambda,
      });
      points.push({ vds: Number(vds.toFixed(3)), id: op.idMa });
    }
    return { vgs, points };
  });
}

/**
 * Computes normalized inversion-layer thickness [0..1] along the channel x in [0..1]
 * from source (x=0) to drain (x=1). Reaches 0 at the pinch-off point when vds >= vgs - vth.
 */
export function computeChannelProfile(input: {
  vgsV: number;
  vdsV: number;
  vthV?: number;
  samples?: number;
}): Array<{ x: number; depth: number }> {
  const vthV = input.vthV ?? 0.55;
  const vov = Math.max(0, input.vgsV - vthV);
  const samples = Math.max(8, input.samples ?? 24);
  if (vov <= 0.001) {
    return Array.from({ length: samples + 1 }, (_, i) => ({ x: i / samples, depth: 0 }));
  }

  const maxDepthRef = Math.max(0.5, 3.0 - vthV);
  const vdsEff = Math.min(input.vdsV, vov);
  // Pinch-off point drifts slightly toward source as vds exceeds vov (CLM visualization)
  const excess = Math.max(0, input.vdsV - vov);
  const pinchX = input.vdsV >= vov ? clamp(1 - excess * 0.14, 0.58, 1) : 1;

  const profile: Array<{ x: number; depth: number }> = [];
  for (let i = 0; i <= samples; i++) {
    const x = i / samples;
    if (x >= pinchX && input.vdsV >= vov) {
      profile.push({ x: Number(x.toFixed(3)), depth: 0 });
    } else {
      const localFrac = pinchX > 0 ? Math.min(1, x / pinchX) : 1;
      const localV = Math.max(0, vov - localFrac * vdsEff);
      const depth = clamp(localV / maxDepthRef, 0, 1);
      profile.push({ x: Number(x.toFixed(3)), depth: Number(depth.toFixed(4)) });
    }
  }
  return profile;
}

// ============================================================================
// Digital Timing Waveform Simulator (Rising-Edge Sequential Logic, v2.0)
// ============================================================================

export type TimingCircuitId = "DFF" | "TFF" | "COUNTER_4BIT" | "SHIFT_REG_4BIT";

export interface TimingCircuitSpec {
  id: TimingCircuitId;
  nameZh: string;
  inputLabel: string;
  description: string;
  outputs: string[];
}

export const TIMING_CIRCUITS: TimingCircuitSpec[] = [
  {
    id: "DFF",
    nameZh: "D 触发器 (DFF)",
    inputLabel: "D",
    description: "在每个时钟 CLK 上升沿捕获输入 D 的电平并锁存至输出 Q（同步清零 RST）。",
    outputs: ["Q"],
  },
  {
    id: "TFF",
    nameZh: "T 触发器 (TFF)",
    inputLabel: "T",
    description: "CLK 上升沿到来时，若 T=1 则输出 Q 翻转，若 T=0 则保持不变（二分频核心）。",
    outputs: ["Q"],
  },
  {
    id: "COUNTER_4BIT",
    nameZh: "4 位同步计数器",
    inputLabel: "EN",
    description: "当使能 EN=1 时，每个 CLK 上升沿计数值 +1，循环 0..15，输出 Q3..Q0。",
    outputs: ["Q3", "Q2", "Q1", "Q0"],
  },
  {
    id: "SHIFT_REG_4BIT",
    nameZh: "4 位移位寄存器",
    inputLabel: "SI",
    description: "串行输入 SI 在每个上升沿从 Q0 逐级右移至 Q3（SIPO 串并转换基础）。",
    outputs: ["Q0", "Q1", "Q2", "Q3"],
  },
];

export interface TimingSimulationResult {
  circuitId: TimingCircuitId;
  cycles: number;
  clk: Array<0 | 1>; // sampled at half-cycle resolution: length = cycles * 2
  inputBits: Array<0 | 1>; // length = cycles
  resetBits: Array<0 | 1>; // length = cycles
  outputs: Record<string, Array<0 | 1>>; // length = cycles (state after rising edge i)
  countValues: number[]; // decimal state for counter/shift views
}

export function simulateTimingWaveform(input: {
  circuitId: TimingCircuitId;
  cycles?: number;
  inputBits: Array<0 | 1>;
  resetBits?: Array<0 | 1>;
}): TimingSimulationResult {
  const cycles = clamp(Math.round(input.cycles ?? input.inputBits.length), 4, 16);
  const inBits: Array<0 | 1> = Array.from({ length: cycles }, (_, i) => (input.inputBits[i] ? 1 : 0));
  const rstBits: Array<0 | 1> = Array.from({ length: cycles }, (_, i) => (input.resetBits?.[i] ? 1 : 0));
  const clk: Array<0 | 1> = Array.from({ length: cycles * 2 }, (_, i) => (i % 2 === 0 ? 1 : 0));

  const spec = TIMING_CIRCUITS.find((c) => c.id === input.circuitId) ?? TIMING_CIRCUITS[0];
  const outputs: Record<string, Array<0 | 1>> = {};
  for (const name of spec.outputs) outputs[name] = [];
  const countValues: number[] = [];

  let q = 0;
  let counter = 0;
  let shift = [0, 0, 0, 0];

  for (let c = 0; c < cycles; c++) {
    const inp = inBits[c];
    const rst = rstBits[c];

    if (input.circuitId === "DFF") {
      q = rst ? 0 : inp;
      outputs.Q.push(q as 0 | 1);
      countValues.push(q);
    } else if (input.circuitId === "TFF") {
      if (rst) q = 0;
      else if (inp === 1) q = q ? 0 : 1;
      outputs.Q.push(q as 0 | 1);
      countValues.push(q);
    } else if (input.circuitId === "COUNTER_4BIT") {
      if (rst) counter = 0;
      else if (inp === 1) counter = (counter + 1) & 0x0f;
      outputs.Q3.push(((counter >> 3) & 1) as 0 | 1);
      outputs.Q2.push(((counter >> 2) & 1) as 0 | 1);
      outputs.Q1.push(((counter >> 1) & 1) as 0 | 1);
      outputs.Q0.push((counter & 1) as 0 | 1);
      countValues.push(counter);
    } else {
      if (rst) shift = [0, 0, 0, 0];
      else shift = [inp, shift[0], shift[1], shift[2]];
      outputs.Q0.push(shift[0] as 0 | 1);
      outputs.Q1.push(shift[1] as 0 | 1);
      outputs.Q2.push(shift[2] as 0 | 1);
      outputs.Q3.push(shift[3] as 0 | 1);
      countValues.push((shift[3] << 3) | (shift[2] << 2) | (shift[1] << 1) | shift[0]);
    }
  }

  return { circuitId: input.circuitId, cycles, clk, inputBits: inBits, resetBits: rstBits, outputs, countValues };
}
