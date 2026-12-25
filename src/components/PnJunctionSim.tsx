import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, Flame, Thermometer, Zap } from "lucide-react";
import {
  MATERIALS,
  computePnJunction,
  sweepPnCurve,
  type SemiconductorMaterial,
} from "../physics/models.ts";

interface Carrier {
  kind: "hole" | "electron";
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  vx: number;
  vy: number;
  phase: number;
}

const PRESETS: Array<{ label: string; material: SemiconductorMaterial; biasV: number; tempK: number }> = [
  { label: "热平衡 (0 V)", material: "Si", biasV: 0, tempK: 300 },
  { label: "Si 正偏导通 (+0.82 V)", material: "Si", biasV: 0.82, tempK: 300 },
  { label: "Ge 低压开启 (+0.45 V)", material: "Ge", biasV: 0.45, tempK: 300 },
  { label: "反偏耗尽展宽 (-3.8 V)", material: "Si", biasV: -3.8, tempK: 300 },
];

export default function PnJunctionSim({ theme }: { theme: "dark" | "light" }) {
  const [material, setMaterial] = useState<SemiconductorMaterial>("Si");
  const [biasV, setBiasV] = useState<number>(0.72);
  const [temperatureK, setTemperatureK] = useState<number>(300);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const carriersRef = useRef<Carrier[]>([]);

  const result = useMemo(
    () => computePnJunction({ material, biasV, temperatureK }),
    [material, biasV, temperatureK]
  );

  const curve = useMemo(
    () => sweepPnCurve(material, temperatureK, 120),
    [material, temperatureK]
  );

  const resultRef = useRef(result);
  resultRef.current = result;
  const themeRef = useRef(theme);
  themeRef.current = theme;

  // Initialize particles once
  if (carriersRef.current.length === 0) {
    const arr: Carrier[] = [];
    for (let i = 0; i < 36; i++) {
      arr.push({
        kind: "hole",
        x: 0.04 + Math.random() * 0.36,
        y: 0.14 + Math.random() * 0.72,
        vx: (Math.random() - 0.5) * 0.04,
        vy: (Math.random() - 0.5) * 0.05,
        phase: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 36; i++) {
      arr.push({
        kind: "electron",
        x: 0.6 + Math.random() * 0.36,
        y: 0.14 + Math.random() * 0.72,
        vx: (Math.random() - 0.5) * 0.04,
        vy: (Math.random() - 0.5) * 0.05,
        phase: Math.random() * Math.PI * 2,
      });
    }
    carriersRef.current = arr;
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.round(rect.width * dpr));
      canvas.height = Math.max(220, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const r = resultRef.current;
      const isDark = themeRef.current === "dark";
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;

      // Clear background
      ctx.fillStyle = isDark ? "#15120f" : "#faf7f2";
      ctx.fillRect(0, 0, w, h);

      // Map depletion width (80..950 nm) to normalized screen width (0.045..0.34)
      const depFrac = Math.min(0.38, Math.max(0.045, (r.depletionWidthNm - 80) / 2600 + 0.05));
      const depLeft = 0.5 - depFrac / 2;
      const depRight = 0.5 + depFrac / 2;

      // P-region & N-region subtle tints
      ctx.fillStyle = isDark ? "rgba(249, 115, 22, 0.10)" : "rgba(234, 88, 12, 0.08)";
      ctx.fillRect(0, 0, depLeft * w, h);

      ctx.fillStyle = isDark ? "rgba(56, 189, 248, 0.10)" : "rgba(2, 132, 199, 0.08)";
      ctx.fillRect(depRight * w, 0, (1 - depRight) * w, h);

      // Depletion barrier zone
      const grad = ctx.createLinearGradient(depLeft * w, 0, depRight * w, 0);
      grad.addColorStop(0, isDark ? "rgba(249, 115, 22, 0.16)" : "rgba(234, 88, 12, 0.12)");
      grad.addColorStop(0.5, isDark ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.04)");
      grad.addColorStop(1, isDark ? "rgba(56, 189, 248, 0.16)" : "rgba(2, 132, 199, 0.12)");
      ctx.fillStyle = grad;
      ctx.fillRect(depLeft * w, 0, (depRight - depLeft) * w, h);

      // Junction & depletion edge lines
      ctx.strokeStyle = isDark ? "rgba(255, 232, 208, 0.25)" : "rgba(45, 32, 18, 0.22)";
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(depLeft * w, 0);
      ctx.lineTo(depLeft * w, h);
      ctx.moveTo(depRight * w, 0);
      ctx.lineTo(depRight * w, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Fixed immobile ionized acceptors (-) & donors (+) inside depletion zone
      const ionRows = 4;
      const ionCols = Math.max(1, Math.min(4, Math.floor((depFrac * w) / 28)));
      ctx.font = "bold 12px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let c = 0; c < ionCols; c++) {
        for (let row = 0; row < ionRows; row++) {
          const y = h * (0.23 + row * 0.18);
          const lx = (depLeft + ((c + 0.5) / ionCols) * (depFrac / 2 - 0.004)) * w;
          const rx = (0.5 + 0.004 + ((c + 0.5) / ionCols) * (depFrac / 2 - 0.004)) * w;
          ctx.fillStyle = isDark ? "rgba(249, 115, 22, 0.55)" : "rgba(234, 88, 12, 0.6)";
          ctx.beginPath();
          ctx.arc(lx, y, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.fillText("−", lx, y + 0.5);

          ctx.fillStyle = isDark ? "rgba(56, 189, 248, 0.55)" : "rgba(2, 132, 199, 0.6)";
          ctx.beginPath();
          ctx.arc(rx, y, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.fillText("+", rx, y + 0.5);
        }
      }

      // Built-in E-field arrows pointing N -> P
      const arrowCount = r.regime === "forward_conducting" ? 1 : 2;
      ctx.strokeStyle = isDark ? "rgba(251, 191, 36, 0.72)" : "rgba(217, 119, 6, 0.85)";
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < arrowCount; i++) {
        const y = arrowCount === 1 ? h * 0.5 : h * (0.34 + i * 0.32);
        const x1 = Math.min(w - 30, depRight * w - 6);
        const x2 = Math.max(30, depLeft * w + 6);
        if (x1 - x2 > 18) {
          ctx.beginPath();
          ctx.moveTo(x1, y);
          ctx.lineTo(x2, y);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x2, y);
          ctx.lineTo(x2 + 6, y - 4);
          ctx.lineTo(x2 + 6, y + 4);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Update & draw free carriers
      const tempJitter = (r.temperatureK / 300) * 0.08;
      const drift = r.carrierDriftVelocityNorm; // + = forward injection, - = reverse sweep/breakdown
      const isForward = drift > 0.25;
      const isBreakdown = r.regime === "reverse_breakdown";

      for (const p of carriersRef.current) {
        p.phase += dt * 4;
        const thermalX = Math.sin(p.phase * 1.3 + p.y * 9) * tempJitter * 0.35;
        const thermalY = Math.cos(p.phase + p.x * 7) * tempJitter * 0.5;

        if (p.kind === "hole") {
          if (isForward) {
            p.x += (drift * 0.42 + thermalX) * dt;
            if (p.x > 0.96) p.x = 0.03;
          } else if (isBreakdown) {
            p.x += (drift * 0.45 + thermalX) * dt;
            if (p.x < 0.03) p.x = 0.96;
          } else {
            p.x += (p.vx + thermalX + drift * 0.05) * dt;
            if (p.x < 0.03) { p.x = 0.03; p.vx = Math.abs(p.vx); }
            if (p.x > depLeft - 0.015) { p.x = depLeft - 0.015; p.vx = -Math.abs(p.vx); }
          }
        } else {
          if (isForward) {
            p.x += (-drift * 0.42 + thermalX) * dt;
            if (p.x < 0.03) p.x = 0.96;
          } else if (isBreakdown) {
            p.x += (-drift * 0.45 + thermalX) * dt;
            if (p.x > 0.96) p.x = 0.03;
          } else {
            p.x += (p.vx + thermalX - drift * 0.05) * dt;
            if (p.x > 0.97) { p.x = 0.97; p.vx = -Math.abs(p.vx); }
            if (p.x < depRight + 0.015) { p.x = depRight + 0.015; p.vx = Math.abs(p.vx); }
          }
        }

        p.y += (p.vy + thermalY) * dt;
        if (p.y < 0.12) { p.y = 0.12; p.vy = Math.abs(p.vy); }
        if (p.y > 0.88) { p.y = 0.88; p.vy = -Math.abs(p.vy); }

        const px = p.x * w;
        const py = p.y * h;
        if (p.kind === "hole") {
          ctx.fillStyle = isDark ? "#fb923c" : "#ea580c";
          ctx.beginPath();
          ctx.arc(px, py, 4.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = isDark ? "#38bdf8" : "#0284c7";
          ctx.beginPath();
          ctx.arc(px, py, 3.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Labels
      ctx.font = "600 12px MiSans, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = isDark ? "#fed7aa" : "#9a3412";
      ctx.fillText("P 型区 (多数载流子: 空穴 h⁺)", 12, 20);
      ctx.textAlign = "right";
      ctx.fillStyle = isDark ? "#bae6fd" : "#075985";
      ctx.fillText("N 型区 (多数载流子: 电子 e⁻)", w - 12, 20);

      ctx.textAlign = "center";
      ctx.font = "600 11px Consolas, monospace";
      ctx.fillStyle = isDark ? "#fbbf24" : "#b45309";
      ctx.fillText(`W = ${r.depletionWidthNm} nm  |  E_in ←`, w / 2, h - 14);

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // SVG I-V Curve coordinates
  const svgW = 420;
  const svgH = 220;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const mapX = (v: number) => padL + ((v - -5) / 6) * plotW;
  const mapY = (i: number) => padT + plotH - ((Math.max(-52, Math.min(58, i)) - -52) / 110) * plotH;

  const polyline = curve.map((p) => `${mapX(p.v).toFixed(1)},${mapY(p.i).toFixed(1)}`).join(" ");
  const matColor = MATERIALS[material].accentColor;
  const zeroX = mapX(0);
  const zeroY = mapY(0);

  return (
    <div className="panel-enter controls-stack">
      <div className="sim-grid">
        <div className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">
                <Zap size={17} color="var(--accent)" />
                PN 结载流子漂移与耗尽层实时动画
              </h2>
              <p className="card-sub">
                基于 Shockley 方程与突变结耗尽层宽度公式（60 fps Canvas 渲染）
              </p>
            </div>
            <span
              className={`badge ${
                result.regime === "forward_conducting"
                  ? "green"
                  : result.regime === "reverse_breakdown"
                    ? "red"
                    : "accent"
              }`}
            >
              {result.regimeLabel}
            </span>
          </div>

          <div className="canvas-frame">
            <canvas ref={canvasRef} />
          </div>

          <div className="metrics-grid" style={{ marginTop: 14 }}>
            <div className="metric-tile">
              <span>电流 I (mA)</span>
              <strong style={{ color: result.currentMa > 1 ? "var(--green)" : result.currentMa < -1 ? "var(--red)" : "var(--text)" }}>
                {result.currentMa.toFixed(3)}
              </strong>
            </div>
            <div className="metric-tile">
              <span>耗尽层宽度 W</span>
              <strong>{result.depletionWidthNm} nm</strong>
            </div>
            <div className="metric-tile">
              <span>有效势垒 Vbi − V</span>
              <strong>{result.barrierHeightV.toFixed(3)} V</strong>
            </div>
            <div className="metric-tile">
              <span>峰值内建电场</span>
              <strong>{result.electricFieldKvCm.toFixed(1)} kV/cm</strong>
            </div>
            <div className="metric-tile">
              <span>禁带宽度 Eg(T)</span>
              <strong>{result.bandgapEv.toFixed(3)} eV</strong>
            </div>
            <div className="metric-tile">
              <span>热电压 kT/q</span>
              <strong>{result.thermalVoltageMv.toFixed(2)} mV</strong>
            </div>
          </div>
        </div>

        <div className="card controls-stack">
          <div className="card-head" style={{ marginBottom: 4 }}>
            <h2 className="card-title">
              <Activity size={17} color="var(--cyan)" />
              偏置与材料参数
            </h2>
          </div>

          <div className="control-row">
            <span className="control-label">半导体材料</span>
            <div className="pill-group">
              {(["Si", "Ge"] as const).map((m) => (
                <button
                  key={m}
                  className={`pill-btn ${m === "Ge" ? "cyan" : ""} ${material === m ? "active" : ""}`}
                  onClick={() => setMaterial(m)}
                >
                  {m === "Si" ? "硅 Silicon (Si)" : "锗 Germanium (Ge)"}
                </button>
              ))}
            </div>
          </div>

          <div className="control-row">
            <div className="control-label">
              <span>外加偏置电压 V_bias</span>
              <strong>{biasV >= 0 ? `+${biasV.toFixed(2)}` : biasV.toFixed(2)} V</strong>
            </div>
            <input
              type="range"
              min={-5}
              max={1}
              step={0.01}
              value={biasV}
              onChange={(e) => setBiasV(Number(e.target.value))}
            />
          </div>

          <div className="control-row">
            <div className="control-label">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Thermometer size={13} /> 结温 Temperature
              </span>
              <strong>{temperatureK} K ({temperatureK - 273} °C)</strong>
            </div>
            <input
              type="range"
              min={250}
              max={400}
              step={1}
              value={temperatureK}
              onChange={(e) => setTemperatureK(Number(e.target.value))}
            />
          </div>

          <div className="control-row">
            <span className="control-label">快速实验预设</span>
            <div className="pill-group">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  className="pill-btn"
                  onClick={() => {
                    setMaterial(p.material);
                    setBiasV(p.biasV);
                    setTemperatureK(p.tempK);
                  }}
                >
                  <Flame size={12} /> {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="svg-stage">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} role="img" aria-label="PN Junction I-V Characteristic">
              {/* Grid lines */}
              {[-4, -2, 0, 1].map((v) => (
                <line key={v} x1={mapX(v)} y1={padT} x2={mapX(v)} y2={svgH - padB} stroke="var(--grid-line)" strokeWidth="1" />
              ))}
              {[-40, -20, 0, 20, 40].map((i) => (
                <line key={i} x1={padL} y1={mapY(i)} x2={svgW - padR} y2={mapY(i)} stroke="var(--grid-line)" strokeWidth="1" />
              ))}

              {/* Axes */}
              <line x1={padL} y1={zeroY} x2={svgW - padR} y2={zeroY} stroke="var(--text-dim)" strokeWidth="1.2" />
              <line x1={zeroX} y1={padT} x2={zeroX} y2={svgH - padB} stroke="var(--text-dim)" strokeWidth="1.2" />

              {/* Curve */}
              <polyline fill="none" stroke={matColor} strokeWidth="2.5" strokeLinejoin="round" points={polyline} />

              {/* Operating point */}
              <circle cx={mapX(biasV)} cy={mapY(result.currentMa)} r="5.5" fill={matColor} stroke="#fff" strokeWidth="1.8" />

              {/* Axis labels */}
              <text x={svgW - padR} y={svgH - 8} textAnchor="end" fill="var(--text-muted)" fontSize="11" fontFamily="Consolas, monospace">
                V_bias (V): -5 .. +1
              </text>
              <text x={8} y={padT + 10} fill="var(--text-muted)" fontSize="10" fontFamily="Consolas, monospace">
                I (mA)
              </text>
              <text x={mapX(-5)} y={svgH - 14} fill="var(--text-dim)" fontSize="10" fontFamily="Consolas, monospace">
                -5V
              </text>
              <text x={zeroX + 4} y={svgH - 14} fill="var(--text-dim)" fontSize="10" fontFamily="Consolas, monospace">
                0
              </text>
              <text x={mapX(1)} y={svgH - 14} textAnchor="end" fill="var(--text-dim)" fontSize="10" fontFamily="Consolas, monospace">
                +1V
              </text>
            </svg>
          </div>

          <div className="formula-box">
            <div>
              <span className="mono">I = I_s(T) · (exp(V / (n·V_T)) − 1)</span>
            </div>
            <div>
              Si 约 0.65 V 开启，Ge 约 0.30 V 开启；升高温度会让禁带宽度 Eg 变窄并推高反向漏电流 I_s。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
