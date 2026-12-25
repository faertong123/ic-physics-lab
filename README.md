<div align="center">

<img src="docs/assets/banner.jpg" alt="IC Physics Lab Banner" width="100%" />

# IC Physics Lab

**交互式集成电路物理与工艺仿真实验室**  
纯前端实时演算 · 零后端依赖 · 面向集成电路工程技术学习与教学演示

[English README](README_EN.md) · [物理模型源码](src/physics/models.ts) · [MITNC-1.0 License](LICENSE)

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=111)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tests](https://img.shields.io/badge/Node_Test-7%2F7_passing-34d399?style=flat-square)
![License](https://img.shields.io/badge/License-MITNC--1.0-f97316?style=flat-square)

</div>

---

## 核心仿真模块

| 模块 | 核心物理 / 工程模型 | 交互特性 |
| :--- | :--- | :--- |
| **PN 结载流子仿真** | Shockley 方程 + Varshni 温度禁带定律 + 突变结耗尽层公式 | 60 fps `<canvas>` 实时漂移载流子与内建电场、Si/Ge 切换、偏置 `−5.0..+1.0 V`、结温 `250..400 K`、同步 SVG `I-V` 曲线 |
| **CMOS 互补反相器** | Shichman-Hodges MOSFET 模型 + 二分法 KCL 求解 | 实时 PMOS/NMOS 导通沟道强弱、直通短路电流尖峰 `I_DD`、瞬态功耗 `P`、VTC 与 `I_DD` 双曲线、连续脉冲扫频 |
| **8 步晶圆制造工艺** | P-Si 热氧化 → 旋涂光刻胶 → DUV/EUV 光刻 → 刻蚀 → 离子注入 → RTA → 铜大马士革 → CMP | 剖面图逐步演进动画、自动播放 / 单步步进、干法 RIE vs 湿法刻蚀底切对比、DUV 193nm / EUV 13.5nm 切换 |
| **数字逻辑与算术台** | 组合逻辑与时序双稳态布尔求值引擎 | `AND / OR / NAND / XOR / 半加器 / 全加器 / 2选1 MUX / SR 锁存器`、点击开关实时高亮真值表 |

## 视觉与交互设计

- **暖黑曜石 + 铜橙科技风**（`#12100e` / `#f97316` / `#38bdf8`），支持 **Telegram 风格纯 CSS 圆形扩散深浅色切换**（View Transitions API）。
- **字体排印**：正文 `MiSans`、公式与参数读数 `Consolas`。
- **响应式布局**：桌面端四栏滑动胶囊标签切换，移动端自动切换为 `2×2` 网格与自适应单列布局。
- **物理与 UI 解耦**：所有方程与真值表集中在 [`src/physics/models.ts`](src/physics/models.ts)，可直接用 Node.js 24 原生 TypeScript 测试运行器验证。

## 快速开始

```bash
git clone https://github.com/faertong123/ic-physics-lab.git
cd ic-physics-lab

npm install
npm run dev      # 本地开发服务器 (http://localhost:5174)
npm test         # 运行纯 TS 物理模型单元测试 (Node 22.6+ / 24+)
npm run build    # TypeScript 类型检查 + 生产构建 (dist/)
```

## 目录结构

```text
ic-physics-lab/
├── docs/assets/banner.jpg            # 项目封面图
├── src/
│   ├── physics/models.ts             # 纯 TypeScript 物理仿真与逻辑求值引擎
│   ├── components/
│   │   ├── PnJunctionSim.tsx         # PN 结载流子 Canvas + I-V SVG
│   │   ├── CmosInverterSim.tsx       # CMOS 反相器电路 + 双曲线 VTC/IDD
│   │   ├── CmosProcessSim.tsx        # 8 步晶圆制造剖面图动画
│   │   └── LogicGateSim.tsx          # 数字逻辑门与动态真值表
│   ├── styles/app.css                # 暖黑曜石主题 + 圆形扩散切换动画
│   ├── App.tsx                       # 顶栏导航与主题切换壳层
│   └── main.tsx                      # React 挂载入口
├── tests/physics.test.ts             # Node 原生单元测试
├── LICENSE                           # MITNC-1.0
└── package.json
```

## 配套项目

- **[ic-rag-workbench](https://github.com/faertong123/ic-rag-workbench)** — 面向集成电路专业课程的可溯源 RAG 知识库问答工作台（FastAPI + Cloudflare Workers BYOK + React）。

## 开源协议

本项目采用 **[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)** 协议开源（`SPDX-License-Identifier: LicenseRef-MITNC-1.0`）。独立开发者、研究者与企业可自由使用、修改与二次分发，但明确排除 Anthropic 及其关联方与 Claude 相关产品/训练流水线。
