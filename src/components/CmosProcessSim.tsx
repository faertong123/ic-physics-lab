import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Layers, Pause, Play } from "lucide-react";
import {
  FABRICATION_STEPS,
  type EtchMode,
  type LithoNode,
} from "../physics/models.ts";

export default function CmosProcessSim() {
  const [step, setStep] = useState<number>(1);
  const [playing, setPlaying] = useState<boolean>(false);
  const [etchMode, setEtchMode] = useState<EtchMode>("RIE");
  const [lithoNode, setLithoNode] = useState<LithoNode>("DUV_193");

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => (s >= 8 ? 1 : s + 1));
    }, 1800);
    return () => window.clearInterval(id);
  }, [playing]);

  const current = FABRICATION_STEPS[step - 1];
  const hasOxide = step >= 1;
  const hasPR = step >= 2 && step <= 4;
  const hasLithoOpening = step >= 3;
  const hasEtchedOx = step >= 4;
  const hasDoping = step >= 5;
  const isAnnealed = step >= 6;
  const hasCu = step >= 7;
  const isCmpFlat = step >= 8;

  // Etch undercut width differs between anisotropic RIE and isotropic WET
  const undercut = etchMode === "WET" && hasEtchedOx ? 16 : 0;
  const lightColor = lithoNode === "EUV_13_5" ? "#a855f7" : "#38bdf8";

  return (
    <div className="panel-enter controls-stack">
      <div className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">
              <Layers size={17} color="var(--accent)" />
              8 步 CMOS 晶圆制造剖面图动画
            </h2>
            <p className="card-sub">
              从 P-Si 衬底热氧化到光刻、刻蚀、离子注入、快速退火、铜大马士革互连与 CMP 平坦化
            </p>
          </div>
          <div className="pill-group">
            <button
              className={`pill-btn ${etchMode === "RIE" ? "active" : ""}`}
              onClick={() => setEtchMode("RIE")}
            >
              干法 RIE (陡直)
            </button>
            <button
              className={`pill-btn ${etchMode === "WET" ? "active" : ""}`}
              onClick={() => setEtchMode("WET")}
            >
              湿法刻蚀 (底切)
            </button>
            <button
              className={`pill-btn cyan ${lithoNode === "DUV_193" ? "active" : ""}`}
              onClick={() => setLithoNode("DUV_193")}
            >
              DUV 193nm
            </button>
            <button
              className={`pill-btn cyan ${lithoNode === "EUV_13_5" ? "active" : ""}`}
              onClick={() => setLithoNode("EUV_13_5")}
            >
              EUV 13.5nm
            </button>
          </div>
        </div>

        <div className="step-strip" style={{ marginBottom: 14 }}>
          {FABRICATION_STEPS.map((s) => (
            <button
              key={s.step}
              className={`step-node ${s.step === step ? "active" : s.step < step ? "done" : ""}`}
              onClick={() => {
                setPlaying(false);
                setStep(s.step);
              }}
            >
              <span className="idx">0{s.step}</span>
              <span className="code">{s.code}</span>
            </button>
          ))}
        </div>

        <div className="sim-grid">
          <div className="svg-stage">
            <svg viewBox="0 0 600 285" role="img" aria-label={`CMOS Fabrication Step ${step}`}>
              {/* Subtle cleanroom grid */}
              {[60, 120, 180, 240].map((y) => (
                <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="var(--grid-line)" />
              ))}

              {/* Step 3 Litho UV beams */}
              {step === 3 && (
                <g opacity="0.65">
                  <rect x="85" y="18" width="140" height="8" rx="3" fill="#64748b" />
                  <rect x="375" y="18" width="140" height="8" rx="3" fill="#64748b" />
                  <polygon points="155,26 195,26 205,126 145,126" fill={lightColor} opacity="0.32" />
                  <polygon points="405,26 445,26 455,126 395,126" fill={lightColor} opacity="0.32" />
                  <text x="300" y="25" textAnchor="middle" fill={lightColor} fontSize="11" fontWeight="700" fontFamily="Consolas, monospace">
                    {lithoNode === "EUV_13_5" ? "EUV 13.5 nm 极紫外光刻" : "DUV 193 nm 深紫外光刻"}
                  </text>
                </g>
              )}

              {/* Step 5 Ion Implantation arrows */}
              {step === 5 && (
                <g stroke="#34d399" strokeWidth="2.4">
                  {[160, 180, 200, 400, 420, 440].map((ix) => (
                    <g key={ix}>
                      <line x1={ix} y1="36" x2={ix} y2="146" />
                      <polygon points={`${ix - 5},138 ${ix + 5},138 ${ix},150`} fill="#34d399" />
                    </g>
                  ))}
                  <text x="300" y="54" textAnchor="middle" fill="#34d399" fontSize="11.5" fontWeight="700" fontFamily="Consolas, monospace">
                    As⁺ / P⁺ 高能离子注入 (30–80 keV)
                  </text>
                </g>
              )}

              {/* Step 6 RTA thermal glow */}
              {step === 6 && (
                <g>
                  <rect x="60" y="90" width="480" height="175" rx="14" fill="rgba(249,115,22,0.12)" stroke="rgba(249,115,22,0.45)" strokeDasharray="6 4" />
                  <text x="300" y="76" textAnchor="middle" fill="#fb923c" fontSize="12" fontWeight="700" fontFamily="Consolas, monospace">
                    RTA 快速热退火 1050 °C · 晶格修复 &amp; 杂质激活
                  </text>
                </g>
              )}

              {/* Step 8 CMP rotating pad */}
              {step === 8 && (
                <g>
                  <rect x="62" y="102" width="476" height="18" rx="6" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" />
                  <text x="300" y="92" textAnchor="middle" fill="#fbbf24" fontSize="11.5" fontWeight="700" fontFamily="Consolas, monospace">
                    CMP 研磨垫 · 全局平坦度 &lt; 1 nm
                  </text>
                </g>
              )}

              {/* P-Si Substrate */}
              <rect x="60" y="168" width="480" height="92" rx="4" fill="#334155" stroke="#64748b" />
              <text x="300" y="232" textAnchor="middle" fill="#cbd5e1" fontSize="13" fontWeight="700">
                P-Si 单晶硅衬底
              </text>

              {/* n+ Source / Drain doped regions */}
              {hasDoping && (
                <g>
                  <path
                    d="M 134 168 L 222 168 Q 222 206 178 206 Q 134 206 134 168 Z"
                    fill={isAnnealed ? "#059669" : "#10b981"}
                    fillOpacity={isAnnealed ? 0.92 : 0.65}
                    stroke="#6ee7b7"
                  />
                  <path
                    d="M 378 168 L 466 168 Q 466 206 422 206 Q 378 206 378 168 Z"
                    fill={isAnnealed ? "#059669" : "#10b981"}
                    fillOpacity={isAnnealed ? 0.92 : 0.65}
                    stroke="#6ee7b7"
                  />
                  <text x="178" y="191" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700" fontFamily="Consolas, monospace">
                    n+ Source
                  </text>
                  <text x="422" y="191" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700" fontFamily="Consolas, monospace">
                    n+ Drain
                  </text>
                </g>
              )}

              {/* SiO2 Thermal Oxide layer */}
              {hasOxide && !hasEtchedOx && (
                <rect x="60" y="138" width="480" height="30" fill="#60a5fa" fillOpacity="0.58" stroke="#93c5fd" />
              )}
              {hasEtchedOx && (
                <g fill="#60a5fa" fillOpacity="0.58" stroke="#93c5fd">
                  {/* Left oxide */}
                  <polygon points={`60,138 ${146 - undercut},138 ${146},168 60,168`} />
                  {/* Center oxide */}
                  <polygon points={`${210 + undercut},138 ${390 - undercut},138 ${390},168 ${210},168`} />
                  {/* Right oxide */}
                  <polygon points={`${454 + undercut},138 540,138 540,168 ${454},168`} />
                </g>
              )}

              {/* Photoresist layer (Steps 2..4) */}
              {hasPR && !hasLithoOpening && (
                <rect x="60" y="114" width="480" height="24" fill="#f59e0b" fillOpacity="0.72" stroke="#fbbf24" />
              )}
              {hasPR && hasLithoOpening && (
                <g fill="#f59e0b" fillOpacity="0.72" stroke="#fbbf24">
                  <rect x="60" y="114" width="86" height="24" />
                  <rect x="210" y="114" width="180" height="24" />
                  <rect x="454" y="114" width="86" height="24" />
                </g>
              )}

              {/* Cu Damascene Metallization */}
              {hasCu && (
                <g>
                  {/* Copper overburden before CMP */}
                  {!isCmpFlat && (
                    <path
                      d="M 60 120 L 540 120 L 540 138 L 454 138 L 454 168 L 390 168 L 390 138 L 210 138 L 210 168 L 146 168 L 146 138 L 60 138 Z"
                      fill="#f97316"
                      stroke="#fdba74"
                      strokeWidth="1.5"
                    />
                  )}
                  {/* Flat inlaid copper contacts after CMP */}
                  {isCmpFlat && (
                    <>
                      <rect x="146" y="136" width="64" height="32" fill="#f97316" stroke="#fdba74" strokeWidth="1.5" />
                      <rect x="390" y="136" width="64" height="32" fill="#f97316" stroke="#fdba74" strokeWidth="1.5" />
                      <text x="178" y="156" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700" fontFamily="Consolas, monospace">Cu M1</text>
                      <text x="422" y="156" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700" fontFamily="Consolas, monospace">Cu M1</text>
                    </>
                  )}
                </g>
              )}

              {/* Layer legend */}
              <text x="64" y="278" fill="var(--text-dim)" fontSize="11" fontFamily="Consolas, monospace">
                Step {step}/8 · {current.layerTag} · 刻蚀模式: {etchMode}
              </text>
            </svg>
          </div>

          <div className="controls-stack">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span className="badge accent">STEP 0{current.step} · {current.code}</span>
              <div className="pill-group">
                <button
                  className="icon-btn"
                  onClick={() => {
                    setPlaying(false);
                    setStep((s) => Math.max(1, s - 1));
                  }}
                  aria-label="上一步"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  className={`pill-btn ${playing ? "primary" : ""}`}
                  onClick={() => setPlaying((p) => !p)}
                >
                  {playing ? <Pause size={13} /> : <Play size={13} />}
                  {playing ? "暂停" : "自动播放"}
                </button>
                <button
                  className="icon-btn"
                  onClick={() => {
                    setPlaying(false);
                    setStep((s) => Math.min(8, s + 1));
                  }}
                  aria-label="下一步"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div>
              <h3 style={{ margin: "4px 0", fontSize: 18 }}>{current.titleZh}</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-muted)" }}>{current.titleEn}</p>
            </div>

            <div className="metrics-grid">
              <div className="metric-tile">
                <span>工艺条件</span>
                <strong style={{ fontSize: 12.5 }}>{current.tempOrEnergy}</strong>
              </div>
              <div className="metric-tile">
                <span>目标厚度 / 指标</span>
                <strong style={{ fontSize: 12.5 }}>{current.thicknessLabel}</strong>
              </div>
            </div>

            <div className="metric-tile">
              <span>核心设备</span>
              <strong style={{ fontSize: 13 }}>{current.equipment}</strong>
            </div>

            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: "var(--text)" }}>
              {current.summary}
            </p>

            <div className="formula-box">
              <strong>工程要点：</strong>{current.keyInsight}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
