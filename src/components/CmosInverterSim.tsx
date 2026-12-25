import { useEffect, useMemo, useState } from "react";
import { Cpu, Pause, Play } from "lucide-react";
import { computeCmosInverter, sweepCmosVtc } from "../physics/models.ts";

export default function CmosInverterSim() {
  const vdd = 1.8;
  const [vinV, setVinV] = useState<number>(0);
  const [betaRatio, setBetaRatio] = useState<number>(1.0);
  const [pulsing, setPulsing] = useState<boolean>(false);

  useEffect(() => {
    if (!pulsing) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const wave = 0.5 - 0.5 * Math.cos(t * 1.4);
      setVinV(Number((wave * vdd).toFixed(3)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pulsing]);

  const res = useMemo(() => computeCmosInverter({ vinV, vddV: vdd, betaRatio }), [vinV, betaRatio]);
  const vtc = useMemo(() => sweepCmosVtc(vdd, betaRatio, 84), [betaRatio]);

  const maxIdd = Math.max(40, ...vtc.map((p) => p.idd));

  // Dual VTC & I_DD SVG geometry
  const W = 440;
  const H = 250;
  const pL = 44;
  const pR = 44;
  const pT = 18;
  const pB = 34;
  const pw = W - pL - pR;
  const ph = H - pT - pB;
  const x = (v: number) => pL + (v / vdd) * pw;
  const yV = (v: number) => pT + ph - (v / vdd) * ph;
  const yI = (i: number) => pT + ph - (i / maxIdd) * ph;

  const vtcPath = vtc.map((p) => `${x(p.vin).toFixed(1)},${yV(p.vout).toFixed(1)}`).join(" ");
  const iddPath = vtc.map((p) => `${x(p.vin).toFixed(1)},${yI(p.idd).toFixed(1)}`).join(" ");

  const pmosOn = res.pmosChannelStrength > 0.02;
  const nmosOn = res.nmosChannelStrength > 0.02;
  const crowbarHot = res.iddUa > 15;

  return (
    <div className="panel-enter controls-stack">
      <div className="sim-grid-equal">
        <div className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">
                <Cpu size={17} color="var(--accent)" />
                CMOS 互补反相器交互电路
              </h2>
              <p className="card-sub">静态功耗趋近于零，仅在翻转瞬态存在直通短路电流 I_DD</p>
            </div>
            <span
              className={`badge ${
                res.logicState === "HIGH" ? "green" : res.logicState === "LOW" ? "cyan" : "red"
              }`}
            >
              Vout: {res.logicState}
            </span>
          </div>

          <div className="svg-stage">
            <svg viewBox="0 0 420 290" role="img" aria-label="CMOS Inverter Schematic">
              {/* VDD rail */}
              <line x1="150" y1="26" x2="290" y2="26" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
              <text x="220" y="18" textAnchor="middle" fill="var(--accent)" fontSize="12" fontWeight="700" fontFamily="Consolas, monospace">
                VDD = {vdd.toFixed(1)} V
              </text>

              {/* GND rail */}
              <line x1="185" y1="262" x2="255" y2="262" stroke="var(--text-dim)" strokeWidth="3" strokeLinecap="round" />
              <line x1="196" y1="269" x2="244" y2="269" stroke="var(--text-dim)" strokeWidth="2" />
              <line x1="208" y1="276" x2="232" y2="276" stroke="var(--text-dim)" strokeWidth="1.6" />

              {/* PMOS vertical path */}
              <line
                x1="220"
                y1="26"
                x2="220"
                y2="68"
                stroke={pmosOn ? "var(--accent)" : "var(--text-dim)"}
                strokeWidth={pmosOn ? 3.5 : 2}
              />
              <line x1="220" y1="68" x2="188" y2="68" stroke={pmosOn ? "var(--accent)" : "var(--text-dim)"} strokeWidth="2.5" />
              <line x1="220" y1="112" x2="188" y2="112" stroke={pmosOn ? "var(--accent)" : "var(--text-dim)"} strokeWidth="2.5" />
              <line
                x1="188"
                y1="62"
                x2="188"
                y2="118"
                stroke={pmosOn ? "var(--accent)" : "var(--text-dim)"}
                strokeWidth={pmosOn ? 3 + res.pmosChannelStrength * 3 : 2}
                strokeDasharray={pmosOn ? undefined : "5 4"}
              />
              {/* PMOS gate oxide & bubble */}
              <line x1="176" y1="64" x2="176" y2="116" stroke="var(--text-muted)" strokeWidth="2.5" />
              <circle cx="168" cy="90" r="6" fill="var(--bg-input)" stroke="var(--text-muted)" strokeWidth="2.2" />
              <text x="242" y="88" fill="var(--accent)" fontSize="12" fontWeight="700" fontFamily="Consolas, monospace">
                PMOS
              </text>
              <text x="242" y="104" fill="var(--text-dim)" fontSize="11" fontFamily="Consolas, monospace">
                {res.pmosRegion}
              </text>

              {/* Output node */}
              <line x1="220" y1="112" x2="220" y2="178" stroke="var(--text-muted)" strokeWidth="2.5" />
              <line x1="220" y1="145" x2="340" y2="145" stroke={res.voutV > 0.9 ? "var(--green)" : "var(--cyan)"} strokeWidth="3" />
              <circle cx="220" cy="145" r="5" fill={res.voutV > 0.9 ? "var(--green)" : "var(--cyan)"} />
              <text x="346" y="141" fill="var(--text)" fontSize="12" fontWeight="700" fontFamily="Consolas, monospace">
                Vout
              </text>
              <text x="346" y="157" fill={res.voutV > 0.9 ? "var(--green)" : "var(--cyan)"} fontSize="13" fontWeight="700" fontFamily="Consolas, monospace">
                {res.voutV.toFixed(2)} V
              </text>

              {/* NMOS vertical path */}
              <line x1="220" y1="178" x2="188" y2="178" stroke={nmosOn ? "var(--cyan)" : "var(--text-dim)"} strokeWidth="2.5" />
              <line x1="220" y1="222" x2="188" y2="222" stroke={nmosOn ? "var(--cyan)" : "var(--text-dim)"} strokeWidth="2.5" />
              <line
                x1="188"
                y1="172"
                x2="188"
                y2="228"
                stroke={nmosOn ? "var(--cyan)" : "var(--text-dim)"}
                strokeWidth={nmosOn ? 3 + res.nmosChannelStrength * 3 : 2}
                strokeDasharray={nmosOn ? undefined : "5 4"}
              />
              <line x1="176" y1="174" x2="176" y2="226" stroke="var(--text-muted)" strokeWidth="2.5" />
              <line
                x1="220"
                y1="222"
                x2="220"
                y2="262"
                stroke={nmosOn ? "var(--cyan)" : "var(--text-dim)"}
                strokeWidth={nmosOn ? 3.5 : 2}
              />
              <text x="242" y="198" fill="var(--cyan)" fontSize="12" fontWeight="700" fontFamily="Consolas, monospace">
                NMOS
              </text>
              <text x="242" y="214" fill="var(--text-dim)" fontSize="11" fontFamily="Consolas, monospace">
                {res.nmosRegion}
              </text>

              {/* Shared Vin input wire */}
              <line x1="56" y1="145" x2="132" y2="145" stroke="var(--text)" strokeWidth="2.5" />
              <line x1="132" y1="90" x2="132" y2="200" stroke="var(--text)" strokeWidth="2.5" />
              <line x1="132" y1="90" x2="162" y2="90" stroke="var(--text)" strokeWidth="2.5" />
              <line x1="132" y1="200" x2="176" y2="200" stroke="var(--text)" strokeWidth="2.5" />
              <circle cx="132" cy="145" r="4" fill="var(--text)" />
              <text x="20" y="140" fill="var(--text)" fontSize="12" fontWeight="700" fontFamily="Consolas, monospace">
                Vin
              </text>
              <text x="16" y="156" fill="var(--accent)" fontSize="13" fontWeight="700" fontFamily="Consolas, monospace">
                {res.vinV.toFixed(2)} V
              </text>

              {/* Animated shoot-through current indicator */}
              {crowbarHot && (
                <g>
                  <rect x="240" y="122" width="76" height="22" rx="6" fill="var(--red-soft)" stroke="var(--red)" strokeWidth="1" />
                  <text x="278" y="137" textAnchor="middle" fill="var(--red)" fontSize="10.5" fontWeight="700" fontFamily="Consolas, monospace">
                    I_DD 峰值!
                  </text>
                </g>
              )}
            </svg>
          </div>

          <div className="metrics-grid" style={{ marginTop: 14 }}>
            <div className="metric-tile">
              <span>直通电流 I_DD</span>
              <strong style={{ color: crowbarHot ? "var(--red)" : "var(--green)" }}>
                {res.iddUa.toFixed(2)} µA
              </strong>
            </div>
            <div className="metric-tile">
              <span>瞬态功耗 P</span>
              <strong>{res.powerUw.toFixed(2)} µW</strong>
            </div>
            <div className="metric-tile">
              <span>翻转阈值 V_M</span>
              <strong>{res.switchingThresholdV.toFixed(3)} V</strong>
            </div>
          </div>
        </div>

        <div className="card controls-stack">
          <div className="card-head" style={{ marginBottom: 4 }}>
            <h2 className="card-title">VTC 电压传输特性与直通电流曲线</h2>
          </div>

          <div className="svg-stage">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="CMOS VTC and IDD curve">
              {[0, 0.45, 0.9, 1.35, 1.8].map((v) => (
                <line key={v} x1={x(v)} y1={pT} x2={x(v)} y2={H - pB} stroke="var(--grid-line)" />
              ))}
              {[0, 0.6, 1.2, 1.8].map((v) => (
                <line key={v} x1={pL} y1={yV(v)} x2={W - pR} y2={yV(v)} stroke="var(--grid-line)" />
              ))}

              {/* Axes */}
              <line x1={pL} y1={H - pB} x2={W - pR} y2={H - pB} stroke="var(--text-dim)" />
              <line x1={pL} y1={pT} x2={pL} y2={H - pB} stroke="var(--text-dim)" />
              <line x1={W - pR} y1={pT} x2={W - pR} y2={H - pB} stroke="var(--text-dim)" />

              {/* VTC curve */}
              <polyline fill="none" stroke="var(--cyan)" strokeWidth="2.6" points={vtcPath} />
              {/* IDD curve */}
              <polyline fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeDasharray="6 3" points={iddPath} />

              {/* Operating markers */}
              <line x1={x(vinV)} y1={pT} x2={x(vinV)} y2={H - pB} stroke="var(--text-dim)" strokeDasharray="3 3" opacity="0.55" />
              <circle cx={x(vinV)} cy={yV(res.voutV)} r="5.5" fill="var(--cyan)" stroke="#fff" strokeWidth="1.6" />
              <circle cx={x(vinV)} cy={yI(res.iddUa)} r="5" fill="var(--accent)" stroke="#fff" strokeWidth="1.6" />

              {/* Labels */}
              <text x={pL} y={pT - 5} fill="var(--cyan)" fontSize="10.5" fontFamily="Consolas, monospace">Vout (V)</text>
              <text x={W - pR} y={pT - 5} textAnchor="end" fill="var(--accent)" fontSize="10.5" fontFamily="Consolas, monospace">I_DD (µA)</text>
              <text x={W / 2} y={H - 8} textAnchor="middle" fill="var(--text-muted)" fontSize="11" fontFamily="Consolas, monospace">
                Vin (0 .. 1.8 V)
              </text>
            </svg>
          </div>

          <div className="control-row">
            <div className="control-label">
              <span>输入电压 Vin</span>
              <strong>{vinV.toFixed(2)} V</strong>
            </div>
            <input
              type="range"
              min={0}
              max={vdd}
              step={0.01}
              value={vinV}
              onChange={(e) => {
                setPulsing(false);
                setVinV(Number(e.target.value));
              }}
            />
          </div>

          <div className="control-row">
            <div className="control-label">
              <span>器件宽长比匹配 βp / βn</span>
              <strong>{betaRatio.toFixed(2)}×</strong>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.4}
              step={0.05}
              value={betaRatio}
              onChange={(e) => setBetaRatio(Number(e.target.value))}
            />
          </div>

          <div className="pill-group">
            <button className="pill-btn" onClick={() => { setPulsing(false); setVinV(0); }}>
              输入 0 (0.0 V)
            </button>
            <button className="pill-btn" onClick={() => { setPulsing(false); setVinV(res.switchingThresholdV); }}>
              翻转点 V_M
            </button>
            <button className="pill-btn" onClick={() => { setPulsing(false); setVinV(vdd); }}>
              输入 1 (1.8 V)
            </button>
            <button
              className={`pill-btn ${pulsing ? "primary" : ""}`}
              onClick={() => setPulsing((p) => !p)}
            >
              {pulsing ? <Pause size={13} /> : <Play size={13} />}
              {pulsing ? "暂停脉冲" : "Clock 连续扫频"}
            </button>
          </div>

          <div className="formula-box">
            当 Vin = 0 或 VDD 时，PMOS 与 NMOS <strong>必有一管截止</strong>，无直流通路；
            仅在 <span className="mono">V_thn &lt; Vin &lt; VDD − |V_thp|</span> 的翻转窗口内两管同时导通，产生短路电流尖峰。
          </div>
        </div>
      </div>
    </div>
  );
}
