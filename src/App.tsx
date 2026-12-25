import { useEffect, useState, type MouseEvent } from "react";
import { Binary, Cpu, Github, Layers, Moon, Sun, Zap } from "lucide-react";
import PnJunctionSim from "./components/PnJunctionSim.tsx";
import CmosInverterSim from "./components/CmosInverterSim.tsx";
import CmosProcessSim from "./components/CmosProcessSim.tsx";
import LogicGateSim from "./components/LogicGateSim.tsx";

type TabId = "pn" | "cmos" | "process" | "logic";

const TABS: Array<{ id: TabId; label: string; icon: typeof Zap }> = [
  { id: "pn", label: "PN 结仿真", icon: Zap },
  { id: "cmos", label: "CMOS 反相器", icon: Cpu },
  { id: "process", label: "8 步工艺", icon: Layers },
  { id: "logic", label: "逻辑门台", icon: Binary },
];

type DocumentWithVT = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void> };
};

export default function App() {
  const [tab, setTab] = useState<TabId>("pn");
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      return localStorage.getItem("ic-lab-theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("ic-lab-theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = (e: MouseEvent<HTMLButtonElement>) => {
    const next: "dark" | "light" = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const x = e.clientX || window.innerWidth - 36;
    const y = e.clientY || 28;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    root.style.setProperty("--theme-x", `${x}px`);
    root.style.setProperty("--theme-y", `${y}px`);
    root.style.setProperty("--theme-r", `${r}px`);

    const doc = document as DocumentWithVT;
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTheme(next);
      return;
    }

    root.classList.remove("theme-to-dark", "theme-to-light");
    root.classList.add(next === "dark" ? "theme-to-dark" : "theme-to-light");

    const vt = doc.startViewTransition(() => {
      root.dataset.theme = next;
      setTheme(next);
    });
    vt.finished.finally(() => {
      root.classList.remove("theme-to-dark", "theme-to-light");
    });
  };

  const tabIndex = Math.max(0, TABS.findIndex((t) => t.id === tab));

  return (
    <div className="lab-shell">
      <header className="lab-header">
        <div className="lab-header-inner">
          <div className="lab-brand">
            <div className="lab-brand-mark" aria-hidden="true">
              <Cpu size={20} />
            </div>
            <div>
              <h1>IC Physics Lab</h1>
              <p>交互式集成电路物理与工艺仿真实验室</p>
            </div>
          </div>

          <nav
            className="mode-tabs"
            aria-label="仿真模块切换"
            style={{ ["--tab-index" as string]: tabIndex }}
          >
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={`mode-tab ${tab === id ? "active" : ""}`}
                onClick={() => setTab(id)}
                aria-current={tab === id ? "page" : undefined}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <button
              className="icon-btn"
              onClick={toggleTheme}
              title={theme === "dark" ? "切换为浅色主题" : "切换为深色主题"}
              aria-label="切换主题"
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <a
              className="icon-btn"
              href="https://github.com/faertong123/ic-physics-lab"
              target="_blank"
              rel="noreferrer"
              title="GitHub 仓库"
              aria-label="GitHub 仓库"
            >
              <Github size={17} />
            </a>
          </div>
        </div>
      </header>

      <main className="lab-main">
        {tab === "pn" && <PnJunctionSim theme={theme} />}
        {tab === "cmos" && <CmosInverterSim />}
        {tab === "process" && <CmosProcessSim />}
        {tab === "logic" && <LogicGateSim />}
      </main>

      <footer className="lab-footer">
        <span>IC Physics Lab · 纯前端物理方程驱动仿真（零后端依赖）</span>
        <span>
          配套知识库问答项目：
          <a href="https://github.com/faertong123/ic-rag-workbench" target="_blank" rel="noreferrer">
            ic-rag-workbench
          </a>
        </span>
        <span>License: MITNC-1.0</span>
      </footer>
    </div>
  );
}
