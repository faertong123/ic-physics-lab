import { useMemo, useState } from "react";
import { Sliders, Zap } from "lucide-react";
import {
  computeChannelProfile,
  computeMosfetOperatingPoint,
  sweepMosfetFamily,
  type MosfetType,
} from "../physics/models.ts";

const VGS_FAMILY = [0.8, 1.2, 1.6, 2.0, 2.4, 2.8];

export default function MosfetSim() {
  const [type, setType] = useState<MosfetType>("NMOS");
  const [vgsV, setVgsV] = useState<number>(2.0);
  const [vdsV, setVdsV] = useState<number>(1.8);
  const [wOverL, setWOverL] = useState<number>(4);
  const vthV = 0.55;

  const op = useMemo(
    () => computeMosfetOperatingPoint({ type, vgsV, vdsV, vthV, wOverL }),
    [type, vgsV, vdsV, wOverL]
  );

  const family = useMemo(
    () => sweepMosfetFamily({ type, vthV, wOverL, vgsList: VGS_FAMILY, steps: 60 }),
    [type, wOverL]
  );

  const channel = useMemo(
    () => computeChannelProfile({ vgsV, vdsV, vthV, samples: 28 }),
    [vgsV, vdsV]
  );

  // Build SVG channel polygon path inside cross-section (x: 165..435, y base: 140)
  const chLeft = 166;
  const chRight = 434;
  const chTop = 132;
  const maxThick = 42;
  const chBottomPts = channel.map((p) => {
    const px = chLeft + p.x * (chRight - chLeft);
    const py = chTop + p.depth * maxThick;
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  });
  const channelPoly = `${chLeft},${chTop} ${chBottomPts.join(" ")} ${chRight},${chTop}`;

  // Family I-V SVG coordinates
  const W = 440;
  const H = 250;
  const pL = 48;
  const pR = 20;
  const pT = 18;
  const pB = 34;
  const pw = W - pL - pR;
  const ph = H - pT - pB;
  const maxId = Math.max(
    1,
    ...family.flatMap((f) => f.points.map((pt) => pt.id)),
    op.idMa * 1.12
  );
  const mapX = (v: number) => pL + (v / 3.0) * pw;
  const mapY = (id: number) => pT + ph - (id / maxId) * ph;

  // Saturation locus parabola boundary: Vds = Vgs - Vth
  const satBoundaryPts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const vov = (2.4 * i) / 40;
    const opSat = computeMosfetOperatingPoint({ type, vgsV: vov + vthV, vdsV: vov, vthV, wOverL });
    satBoundaryPts.push(`${mapX(vov).toFixed(1)},${mapY(opSat.idMa).toFixed(1)}`);
  }

  const sdLabel = type === "NMOS" ? "n+" : "p+";
  const subLabel = type === "NMOS" ? "P-Si 衬底 (Body)" : "N-Well 阱区";
  const channelColor = type === "NMOS" ? "#38bdf8" : "#f97316";

  return (
    <div className="panel-enter controls-stack">
      <div className="sim-grid">
        <div className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">
                <Zap size={17} color="var(--accent)" />
                MOSFET 沟道夹断与横截面实时可视化
              </h2>
              <p className="card-sub">拖动 {type === "NMOS" ? "VGS / VDS" : "VSG / VSD"} 观察反型层厚度渐变与饱和夹断</p>
            </div>
            <span
              className={`badge ${
                op.region === "saturation" ? "accent" : op.region === "linear" ? "cyan" : "red"
              }`}
            >
              {op.regionLabel}
            </span>
          </div>

          <div className="svg-stage">
            <svg viewBox="0 0 600 265" role="img" aria-label="MOSFET Channel Pinch-Off Cross Section">
              {/* Substrate */}
              <rect x="44" y="132" width="512" height="106" rx="8" fill={type === "NMOS" ? "#2d3748" : "#3b2f24"} stroke="#64748b" />
              <text x="300" y="218" textAnchor="middle" fill="#cbd5e1" fontSize="13" fontWeight="700">
                {subLabel}
              </text>

              {/* Inversion channel layer */}
              {op.vovV > 0.001 && (
                <polygon
                  points={channelPoly}
                  fill={channelColor}
                  fillOpacity="0.62"
                  stroke={channelColor}
                  strokeWidth="1.5"
                />
              )}

              {/* Source & Drain wells */}
              <rect x="78" y="132" width="90" height="58" rx="10" fill={type === "NMOS" ? "#0284c7" : "#ea580c"} fillOpacity="0.82" stroke="#e2e8f0" />
              <rect x="432" y="132" width="90" height="58" rx="10" fill={type === "NMOS" ? "#0284c7" : "#ea580c"} fillOpacity="0.82" stroke="#e2e8f0" />
              <text x="123" y="166" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700" fontFamily="Consolas, monospace">
                {sdLabel} S
              </text>
              <text x="477" y="166" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700" fontFamily="Consolas, monospace">
                {sdLabel} D
              </text>

              {/* Gate Oxide */}
              <rect x="166" y="114" width="268" height="18" fill="#93c5fd" fillOpacity="0.45" stroke="#bfdbfe" />
              <text x="300" y="127" textAnchor="middle" fill="#eff6ff" fontSize="10.5" fontWeight="700" fontFamily="Consolas, monospace">
                SiO₂ Gate Oxide
              </text>

              {/* Metal Gate / Source / Drain electrodes */}
              <rect x="176" y="84" width="248" height="30" rx="4" fill="#f59e0b" fillOpacity="0.85" stroke="#fde68a" />
              <text x="300" y="103" textAnchor="middle" fill="#1b1815" fontSize="12.5" fontWeight="800" fontFamily="Consolas, monospace">
                GATE ({type === "NMOS" ? "VGS" : "VSG"} = {vgsV.toFixed(2)} V)
              </text>

              <rect x="98" y="106" width="50" height="26" rx="4" fill="#94a3b8" />
              <text x="123" y="96" textAnchor="middle" fill="var(--text)" fontSize="11.5" fontWeight="700" fontFamily="Consolas, monospace">
                Source (0 V)
              </text>

              <rect x="452" y="106" width="50" height="26" rx="4" fill="#94a3b8" />
              <text x="477" y="96" textAnchor="middle" fill="var(--accent)" fontSize="11.5" fontWeight="700" fontFamily="Consolas, monospace">
                Drain ({vdsV.toFixed(2)} V)
              </text>

              {/* Pinch-off callout */}
              {op.pinchedOff && (
                <g>
                  <circle cx="428" cy="134" r="7" fill="none" stroke="#fb7185" strokeWidth="2.4" />
                  <text x="392" y="176" textAnchor="end" fill="#fb7185" fontSize="11.5" fontWeight="700" fontFamily="Consolas, monospace">
                    夹断点 (Pinch-off) →
                  </text>
                </g>
              )}

              {op.region === "cutoff" && (
                <text x="300" y="160" textAnchor="middle" fill="#fb7185" fontSize="12.5" fontWeight="700">
                  栅压低于阈值 Vth ({vthV} V)，反型层尚未形成
                </text>
              )}
            </svg>
          </div>

          <div className="metrics-grid" style={{ marginTop: 14 }}>
            <div className="metric-tile">
              <span>漏极电流 ID</span>
              <strong style={{ color: "var(--accent)" }}>{op.idMa.toFixed(3)} mA</strong>
            </div>
            <div className="metric-tile">
              <span>跨导 gm</span>
              <strong style={{ color: "var(--cyan)" }}>{op.gmMs.toFixed(3)} mS</strong>
            </div>
            <div className="metric-tile">
              <span>过驱动电压 Vov</span>
              <strong>{op.vovV.toFixed(2)} V</strong>
            </div>
            <div className="metric-tile">
              <span>夹断边界 VDS,sat</span>
              <strong>{op.vdsSatV.toFixed(2)} V</strong>
            </div>
            <div className="metric-tile">
              <span>耗散功率 P</span>
              <strong>{op.powerMw.toFixed(3)} mW</strong>
            </div>
          </div>
        </div>

        <div className="card controls-stack">
          <div className="card-head" style={{ marginBottom: 4 }}>
            <h2 className="card-title">
              <Sliders size={17} color="var(--cyan)" />
              输出特性族曲线 ID–VDS
            </h2>
          </div>

          <div className="pill-group">
            {(["NMOS", "PMOS"] as const).map((m) => (
              <button
                key={m}
                className={`pill-btn ${m === "NMOS" ? "cyan" : ""} ${type === m ? "active" : ""}`}
                onClick={() => setType(m)}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="control-row">
            <div className="control-label">
              <span>{type === "NMOS" ? "栅源电压 VGS" : "源栅电压 |VGS|"}</span>
              <strong>{vgsV.toFixed(2)} V</strong>
            </div>
            <input type="range" min={0} max={3.0} step={0.02} value={vgsV} onChange={(e) => setVgsV(Number(e.target.value))} />
          </div>

          <div className="control-row">
            <div className="control-label">
              <span>{type === "NMOS" ? "漏源电压 VDS" : "源漏电压 |VDS|"}</span>
              <strong>{vdsV.toFixed(2)} V</strong>
            </div>
            <input type="range" min={0} max={3.0} step={0.02} value={vdsV} onChange={(e) => setVdsV(Number(e.target.value))} />
          </div>

          <div className="control-row">
            <div className="control-label">
              <span>宽长比 W / L</span>
              <strong>{wOverL.toFixed(1)}×</strong>
            </div>
            <input type="range" min={1} max={12} step={0.5} value={wOverL} onChange={(e) => setWOverL(Number(e.target.value))} />
          </div>

          <div className="svg-stage">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="MOSFET Output Characteristics Family">
              {[0, 0.75, 1.5, 2.25, 3.0].map((v) => (
                <line key={v} x1={mapX(v)} y1={pT} x2={mapX(v)} y2={H - pB} stroke="var(--grid-line)" />
              ))}
              <line x1={pL} y1={H - pB} x2={W - pR} y2={H - pB} stroke="var(--text-dim)" />
              <line x1={pL} y1={pT} x2={pL} y2={H - pB} stroke="var(--text-dim)" />

              {/* Saturation boundary dashed parabola */}
              <polyline fill="none" stroke="var(--amber)" strokeWidth="1.5" strokeDasharray="4 4" points={satBoundaryPts.join(" ")} opacity="0.8" />

              {/* Family curves */}
              {family.map((curve) => {
                const isClose = Math.abs(curve.vgs - vgsV) < 0.22;
                const pts = curve.points.map((pt) => `${mapX(pt.vds).toFixed(1)},${mapY(pt.id).toFixed(1)}`).join(" ");
                return (
                  <polyline
                    key={curve.vgs}
                    fill="none"
                    stroke={isClose ? channelColor : "var(--text-dim)"}
                    strokeWidth={isClose ? 2.6 : 1.4}
                    opacity={isClose ? 1 : 0.45}
                    points={pts}
                  />
                );
              })}

              {/* Operating point */}
              <circle cx={mapX(vdsV)} cy={mapY(op.idMa)} r="5.5" fill={channelColor} stroke="#fff" strokeWidth="1.8" />

              <text x={pL} y={pT - 5} fill="var(--text-muted)" fontSize="10.5" fontFamily="Consolas, monospace">
                ID (max {maxId.toFixed(1)} mA)
              </text>
              <text x={W - pR} y={H - 8} textAnchor="end" fill="var(--text-muted)" fontSize="10.5" fontFamily="Consolas, monospace">
                VDS (0 .. 3.0 V) · 黄虚线为夹断边界
              </text>
            </svg>
          </div>

          <div className="formula-box">
            <span className="mono">饱和区 ID = ½·μCox·(W/L)·(VGS−Vth)²·(1+λVDS)</span>
            <div>λ 沟道长度调制效应使饱和区曲线略微上翘；相同尺寸下 NMOS 载流子迁移率约为 PMOS 的 2 倍。</div>
          </div>
        </div>
      </div>
    </div>
  );
}
