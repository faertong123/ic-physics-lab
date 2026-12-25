import { useMemo, useState } from "react";
import { Binary } from "lucide-react";
import {
  CIRCUITS,
  evaluateCircuit,
  generateTruthTable,
  type CircuitId,
} from "../physics/models.ts";

export default function LogicGateSim() {
  const [circuitId, setCircuitId] = useState<CircuitId>("FULL_ADDER");
  const [inputs, setInputs] = useState<Record<string, 0 | 1>>({
    A: 1,
    B: 0,
    Cin: 1,
    D0: 0,
    D1: 1,
    Sel: 1,
    S: 1,
    R: 0,
  });
  const [prevQ, setPrevQ] = useState<0 | 1>(0);

  const spec = useMemo(
    () => CIRCUITS.find((c) => c.id === circuitId) ?? CIRCUITS[0],
    [circuitId]
  );

  const evaluation = useMemo(
    () => evaluateCircuit(circuitId, inputs, prevQ),
    [circuitId, inputs, prevQ]
  );

  const truthTable = useMemo(() => generateTruthTable(circuitId), [circuitId]);

  const toggleInput = (key: string) => {
    setInputs((prev) => {
      const next: Record<string, 0 | 1> = { ...prev, [key]: prev[key] ? 0 : 1 };
      if (circuitId === "SR_LATCH") {
        const res = evaluateCircuit("SR_LATCH", next, prevQ);
        if (!res.warning && res.outputs.Q !== undefined) {
          setPrevQ(res.outputs.Q);
        }
      }
      return next;
    });
  };

  return (
    <div className="panel-enter controls-stack">
      <div className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">
              <Binary size={17} color="var(--accent)" />
              数字逻辑门与算术单元交互实验台
            </h2>
            <p className="card-sub">点击输入电平开关，实时高亮布尔表达式与真值表对应行</p>
          </div>
          <span className="badge cyan">{spec.category}</span>
        </div>

        <div className="pill-group">
          {CIRCUITS.map((c) => (
            <button
              key={c.id}
              className={`pill-btn ${circuitId === c.id ? "active" : ""}`}
              onClick={() => setCircuitId(c.id)}
            >
              {c.nameZh}
            </button>
          ))}
        </div>
      </div>

      <div className="sim-grid-equal">
        <div className="card controls-stack">
          <div className="card-head" style={{ marginBottom: 4 }}>
            <div>
              <h3 className="card-title">{spec.nameZh}</h3>
              <p className="card-sub">{spec.description}</p>
            </div>
          </div>

          <div className="formula-box">
            <span className="mono">{spec.formula}</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 14, alignItems: "center" }}>
            <div className="controls-stack">
              {spec.inputs.map((inp) => {
                const bit = inputs[inp] ? 1 : 0;
                return (
                  <button
                    key={inp}
                    className={`toggle-switch ${bit === 1 ? "on" : ""}`}
                    onClick={() => toggleInput(inp)}
                  >
                    <span className="mono" style={{ fontWeight: 700 }}>{inp}</span>
                    <span className="toggle-bit">{bit}</span>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                padding: "20px 18px",
                borderRadius: 14,
                border: "2px solid var(--border-strong)",
                background: "var(--bg-input)",
                textAlign: "center",
                minWidth: 108,
                boxShadow: "0 0 18px var(--accent-glow)",
              }}
            >
              <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)" }}>
                {spec.id.replace("_", " ")}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-dim)", marginTop: 4 }}>
                {spec.inputs.length} IN → {spec.outputs.length} OUT
              </div>
            </div>

            <div className="controls-stack">
              {spec.outputs.map((out) => {
                const bit = evaluation.outputs[out] ?? 0;
                return (
                  <div
                    key={out}
                    className="metric-tile"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      borderColor: bit === 1 ? "rgba(52, 211, 153, 0.55)" : "var(--border)",
                      background: bit === 1 ? "var(--green-soft)" : "var(--bg-input)",
                    }}
                  >
                    <span className="mono" style={{ fontSize: 13, fontWeight: 700, margin: 0, color: "var(--text)" }}>
                      {out}
                    </span>
                    <strong style={{ fontSize: 20, color: bit === 1 ? "var(--green)" : "var(--text-dim)" }}>
                      {bit}
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>

          {evaluation.warning && (
            <div className="badge red" style={{ padding: "8px 12px", borderRadius: 10 }}>
              {evaluation.warning}
            </div>
          )}

          {circuitId === "SR_LATCH" && (
            <div className="card-sub">
              当前锁存记忆状态：<span className="mono" style={{ color: "var(--accent)", fontWeight: 700 }}>Q_prev = {prevQ}</span>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <h3 className="card-title">实时真值表 (Truth Table)</h3>
            <span className="badge">{truthTable.length} 状态</span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="truth-table">
              <thead>
                <tr>
                  {spec.inputs.map((i) => (
                    <th key={i}>{i}</th>
                  ))}
                  {spec.outputs.map((o) => (
                    <th key={o} style={{ color: "var(--accent)" }}>{o}</th>
                  ))}
                  {circuitId === "SR_LATCH" && <th>状态说明</th>}
                </tr>
              </thead>
              <tbody>
                {truthTable.map((row, idx) => {
                  const matched = spec.inputs.every((k) => row.inputs[k] === (inputs[k] ? 1 : 0));
                  return (
                    <tr key={idx} className={matched ? "matched" : undefined}>
                      {spec.inputs.map((k) => (
                        <td key={k}>{row.inputs[k]}</td>
                      ))}
                      {spec.outputs.map((o) => (
                        <td key={o}>
                          {circuitId === "SR_LATCH" && row.inputs.S === 0 && row.inputs.R === 0
                            ? o === "Q" ? prevQ : prevQ ? 0 : 1
                            : row.outputs[o]}
                        </td>
                      ))}
                      {circuitId === "SR_LATCH" && <td>{row.note}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
