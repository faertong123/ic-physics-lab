import test from "node:test";
import assert from "node:assert/strict";
import {
  computePnJunction,
  sweepPnCurve,
  computeCmosInverter,
  sweepCmosVtc,
  evaluateCircuit,
  generateTruthTable,
  FABRICATION_STEPS,
} from "../src/physics/models.ts";

test("PN junction: Si vs Ge knee voltage and depletion behavior", () => {
  const siEq = computePnJunction({ material: "Si", biasV: 0, temperatureK: 300 });
  const siRev = computePnJunction({ material: "Si", biasV: -4, temperatureK: 300 });
  const siFwd = computePnJunction({ material: "Si", biasV: 0.85, temperatureK: 300 });
  const geFwd = computePnJunction({ material: "Ge", biasV: 0.45, temperatureK: 300 });

  assert.equal(siEq.regime, "equilibrium");
  assert.ok(siRev.depletionWidthNm > siEq.depletionWidthNm, "Reverse bias must widen depletion zone");
  assert.ok(siFwd.depletionWidthNm < siEq.depletionWidthNm, "Forward bias must narrow depletion zone");
  assert.equal(siFwd.regime, "forward_conducting");
  assert.ok(siFwd.currentMa > 1.0, "Forward Si at 0.85 V should conduct significantly");
  assert.equal(geFwd.regime, "forward_conducting", "Ge conducts earlier than Si near 0.45 V");
  assert.ok(geFwd.builtInPotentialV < siEq.builtInPotentialV, "Ge Vbi < Si Vbi");
});

test("PN junction: higher temperature narrows bandgap and raises reverse saturation current", () => {
  const cold = computePnJunction({ material: "Si", biasV: -1.5, temperatureK: 260 });
  const hot = computePnJunction({ material: "Si", biasV: -1.5, temperatureK: 390 });

  assert.ok(hot.bandgapEv < cold.bandgapEv, "Varshni bandgap must shrink with heat");
  assert.ok(hot.saturationCurrentMa > cold.saturationCurrentMa, "Is must grow with temperature");
  assert.ok(hot.thermalVoltageMv > cold.thermalVoltageMv, "kT/q must increase with temperature");
});

test("PN junction: sweep is monotonic across [-4V, +1V]", () => {
  const pts = sweepPnCurve("Si", 300, 100);
  assert.equal(pts.length, 101);
  for (let i = 1; i < pts.length; i++) {
    assert.ok(pts[i].v > pts[i - 1].v);
    assert.ok(pts[i].i >= pts[i - 1].i - 1e-6, `Non-monotonic I-V at V=${pts[i].v}`);
  }
});

test("PN junction: reverse breakdown activates past -Vbr", () => {
  const brk = computePnJunction({ material: "Ge", biasV: -4.8, temperatureK: 300 });
  assert.equal(brk.regime, "reverse_breakdown");
  assert.ok(brk.currentMa < -1.0, "Breakdown current should flow sharply negative");
});

test("CMOS inverter: static states have ultra-low current and VTC peaks near VDD/2", () => {
  const lowIn = computeCmosInverter({ vinV: 0, vddV: 1.8 });
  const midIn = computeCmosInverter({ vinV: 0.9, vddV: 1.8 });
  const highIn = computeCmosInverter({ vinV: 1.8, vddV: 1.8 });

  assert.equal(lowIn.logicState, "HIGH");
  assert.equal(highIn.logicState, "LOW");
  assert.ok(Math.abs(lowIn.voutV - 1.8) < 1e-6);
  assert.ok(Math.abs(highIn.voutV) < 1e-6);
  assert.ok(lowIn.iddUa < 0.1 && highIn.iddUa < 0.1, "Static IDD must be near zero");
  assert.ok(midIn.iddUa > 20, "Transition shoot-through current must spike strongly");
  assert.ok(Math.abs(midIn.voutV - 0.9) < 0.05, "Matched inverter V_M should sit near VDD/2");

  const vtc = sweepCmosVtc(1.8, 1.0, 60);
  const peak = Math.max(...vtc.map((p) => p.idd));
  assert.equal(vtc.length, 61);
  assert.ok(peak > midIn.iddUa * 0.95);
});

test("CMOS process catalog has all 8 sequential fabrication steps", () => {
  assert.equal(FABRICATION_STEPS.length, 8);
  FABRICATION_STEPS.forEach((s, idx) => {
    assert.equal(s.step, idx + 1);
    assert.ok(s.titleZh.length > 0 && s.equipment.length > 0);
  });
});

test("Digital logic: Full Adder, MUX, and SR Latch truth tables match textbook specs", () => {
  // Full adder 1+1+1 = 3 (S=1, Cout=1)
  const fa = evaluateCircuit("FULL_ADDER", { A: 1, B: 1, Cin: 1 });
  assert.deepEqual(fa.outputs, { S: 1, Cout: 1 });
  assert.equal(generateTruthTable("FULL_ADDER").length, 8);

  // MUX routes D1 when Sel=1, D0 when Sel=0
  assert.deepEqual(evaluateCircuit("MUX_2TO1", { D0: 0, D1: 1, Sel: 1 }).outputs, { Y: 1 });
  assert.deepEqual(evaluateCircuit("MUX_2TO1", { D0: 1, D1: 0, Sel: 0 }).outputs, { Y: 1 });

  // SR Latch set, hold, reset, forbidden
  assert.deepEqual(evaluateCircuit("SR_LATCH", { S: 1, R: 0 }, 0).outputs, { Q: 1, Qn: 0 });
  assert.deepEqual(evaluateCircuit("SR_LATCH", { S: 0, R: 0 }, 1).outputs, { Q: 1, Qn: 0 });
  assert.deepEqual(evaluateCircuit("SR_LATCH", { S: 0, R: 1 }, 1).outputs, { Q: 0, Qn: 1 });
  const forbid = evaluateCircuit("SR_LATCH", { S: 1, R: 1 }, 1);
  assert.ok(forbid.warning && forbid.warning.includes("禁用态"));
});
