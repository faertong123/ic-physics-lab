import { useEffect, useMemo, useState } from "react";
import { Activity, Pause, Play, RotateCcw } from "lucide-react";
import {
  TIMING_CIRCUITS,
  simulateTimingWaveform,
  type TimingCircuitId,
} from "../physics/models.ts";

const DEFAULT_IN: Array<0 | 1> = [1, 0, 1, 1, 0, 1, 1, 1, 0, 1];
const DEFAULT_RST: Array<0 | 1> = [0, 0, 0, 0, 0, 0, 0, 0, 1, 0];

function buildWavePath(bits: Array<0 | 1>, xStart: number, stepW: number, yHigh: number, yLow: number): string {
  if (bits.length === 0) return "";
  let d = `M ${xStart} ${bits[0] ? yHigh : yLow}`;
  for (let i = 0; i < bits.length; i++) {
    const x1 = xStart + (i + 1) * stepW;
    const y = bits[i] ? yHigh : yLow;
    if (i > 0) {
      d += ` L ${xStart + i * stepW} ${y}`;
    }
    d += ` L ${x1} ${y}`;
  }
  return d;
}

export default function TimingWaveSim() {
  const [circuitId, setCircuitId] = useState<TimingCircuitId>("COUNTER_4BIT");
  const [inputBits, setInputBits] = useState<Array<0 | 1>>([...DEFAULT_IN]);
  const [resetBits, setResetBits] = useState<Array<0 | 1>>([...DEFAULT_RST]);
  const [cursor, setCursor] = useState<number>(-1);
  const [playing, setPlaying] = useState<boolean>(false);

  const spec = useMemo(
    () => TIMING_CIRCUITS.find((c) => c.id === circuitId) ?? TIMING_CIRCUITS[0],
    [circuitId]
  );

  const sim = useMemo(
    () => simulateTimingWaveform({ circuitId, cycles: inputBits.length, inputBits, resetBits }),
    [circuitId, inputBits, resetBits]
  );

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setCursor((c) => (c + 1) % inputBits.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [playing, inputBits.length]);

  const toggleIn = (idx: number) => {
    setInputBits((prev) => prev.map((b, i) => (i === idx ? (b ? 0 : 1) : b)));
  };

  const toggleRst = (idx: number) => {
    setResetBits((prev) => prev.map((b, i) => (i === idx ? (b ? 0 : 1) : b)));
  };

  const resetAll = () => {
    setPlaying(false);
    setCursor(-1);
    setInputBits([...DEFAULT_IN]);
    setResetBits([...DEFAULT_RST]);
  };

  // Multi-track SVG logic analyzer layout
  const labelW = 76;
  const cycleW = 58;
  const rowH = 44;
  const tracks: Array<{ name: string; bits: Array<0 | 1>; color: string; isHalf?: boolean }> = [
    { name: "CLK", bits: sim.clk, color: "#fbbf24", isHalf: true },
    { name: spec.inputLabel, bits: sim.inputBits, color: "#38bdf8" },
    { name: "RST", bits: sim.resetBits, color: "#fb7185" },
    ...spec.outputs.map((outName, idx) => ({
      name: outName,
      bits: sim.outputs[outName],
      color: idx % 2 === 0 ? "#34d399" : "#f97316",
    })),
  ];

  const svgW = labelW + sim.cycles * cycleW + 18;
  const svgH = tracks.length * rowH + 34;

  return (
    <div className="panel-enter controls-stack">
      <div className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">
              <Activity size={17} color="var(--accent)" />
              数字时序波形分析器 (Logic Analyzer)
            </h2>
            <p className="card-sub">点击下方每拍电平按钮自由改写激励信号，观察上升沿触发的实时方波输出</p>
          </div>
          <div className="pill-group">
            <button
              className={`pill-btn ${playing ? "primary" : ""}`}
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? <Pause size={13} /> : <Play size={13} />}
              {playing ? "暂停扫描" : "时钟步进"}
            </button>
            <button className="pill-btn" onClick={resetAll}>
              <RotateCcw size={13} /> 重置
            </button>
          </div>
        </div>

        <div className="pill-group" style={{ marginBottom: 14 }}>
          {TIMING_CIRCUITS.map((c) => (
            <button
              key={c.id}
              className={`pill-btn ${circuitId === c.id ? "active" : ""}`}
              onClick={() => setCircuitId(c.id)}
            >
              {c.nameZh}
            </button>
          ))}
        </div>

        <div className="formula-box" style={{ marginBottom: 14 }}>
          {spec.description}
        </div>

        <div className="svg-stage" style={{ overflowX: "auto" }}>
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            style={{ minWidth: 620 }}
            role="img"
            aria-label="Digital Timing Waveform Analyzer"
          >
            {/* Cycle grid & active cursor highlight */}
            {Array.from({ length: sim.cycles }, (_, i) => {
              const cx = labelW + i * cycleW;
              return (
                <g key={i}>
                  {cursor === i && (
                    <rect x={cx} y={8} width={cycleW} height={svgH - 28} fill="rgba(249,115,22,0.12)" />
                  )}
                  <line x1={cx} y1={10} x2={cx} y2={svgH - 22} stroke="var(--grid-line)" strokeDasharray="3 3" />
                  <text x={cx + cycleW / 2} y={svgH - 7} textAnchor="middle" fill="var(--text-dim)" fontSize="10.5" fontFamily="Consolas, monospace">
                    T{i} ({sim.countValues[i]})
                  </text>
                </g>
              );
            })}

            {tracks.map((tr, rIdx) => {
              const yTop = 16 + rIdx * rowH;
              const yHigh = yTop + 8;
              const yLow = yTop + 30;
              const stepW = tr.isHalf ? cycleW / 2 : cycleW;
              return (
                <g key={tr.name}>
                  <text x={14} y={yTop + 23} fill={tr.color} fontSize="12" fontWeight="700" fontFamily="Consolas, monospace">
                    {tr.name}
                  </text>
                  <line x1={labelW} y1={yLow + 6} x2={svgW - 12} y2={yLow + 6} stroke="var(--grid-line)" />
                  <path
                    d={buildWavePath(tr.bits, labelW, stepW, yHigh, yLow)}
                    fill="none"
                    stroke={tr.color}
                    strokeWidth="2.4"
                    strokeLinejoin="miter"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        <div className="controls-stack" style={{ marginTop: 14, gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="badge cyan" style={{ minWidth: 68, justifyContent: "center" }}>
              {spec.inputLabel} 激励
            </span>
            {inputBits.map((bit, i) => (
              <button
                key={i}
                className={`pill-btn mono ${bit === 1 ? "active cyan" : ""}`}
                style={{ padding: "5px 11px", minWidth: 38, justifyContent: "center" }}
                onClick={() => toggleIn(i)}
                title={`切换第 T${i} 拍 ${spec.inputLabel}`}
              >
                {bit}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="badge red" style={{ minWidth: 68, justifyContent: "center" }}>
              RST 清零
            </span>
            {resetBits.map((bit, i) => (
              <button
                key={i}
                className={`pill-btn mono ${bit === 1 ? "active" : ""}`}
                style={{
                  padding: "5px 11px",
                  minWidth: 38,
                  justifyContent: "center",
                  borderColor: bit === 1 ? "var(--red)" : undefined,
                  color: bit === 1 ? "var(--red)" : undefined,
                  background: bit === 1 ? "var(--red-soft)" : undefined,
                }}
                onClick={() => toggleRst(i)}
                title={`切换第 T${i} 拍 RST`}
              >
                {bit}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
