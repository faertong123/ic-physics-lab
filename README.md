<div align="center">

<img src="docs/assets/banner.jpg" alt="IC Physics Lab Banner" width="100%" />

# IC Physics Lab v2.0

**交互式集成电路物理、工艺与时序仿真实验室**  
纯前端实时演算 · 零后端依赖 · 面向集成电路工程技术学习与教学演示

[在线体验 (Live Demo)](https://faertong123.github.io/ic-physics-lab/) · [English README](README_EN.md) · [物理模型源码](src/physics/models.ts) · [MITNC-1.0 License](LICENSE)

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=111)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tests](https://img.shields.io/badge/Node_Test-12%2F12_passing-34d399?style=flat-square)
![Pages](https://img.shields.io/badge/GitHub_Pages-Live-f97316?style=flat-square&logo=githubpages&logoColor=white)
![License](https://img.shields.io/badge/License-MITNC--1.0-f97316?style=flat-square)

</div>

---

## 核心仿真模块（6 Labs）

| 模块 | 核心物理 / 工程模型 | 交互特性 |
| :--- | :--- | :--- |
| **PN 结载流子仿真** | Shockley 方程 + Varshni 温度禁带定律 + 突变结耗尽层公式 | 60 fps `<canvas>` 实时漂移载流子与内建电场、Si/Ge 切换、偏置 `−5.0..+1.0 V`、结温 `250..400 K`、同步 SVG `I-V` 曲线 |
| **MOSFET 沟道夹断** *(v2.0)* | 平方律 + 沟道长度调制 (CLM) | NMOS/PMOS 切换、实时反型层厚度渐变与夹断点高亮、6 条 `ID–VDS` 输出特性族曲线与饱和边界抛物线 |
| **CMOS 互补反相器** | Shichman-Hodges MOSFET 模型 + 二分法 KCL 求解 | 实时 PMOS/NMOS 导通沟道强弱、直通短路电流尖峰 `I_DD`、瞬态功耗 `P`、VTC 与 `I_DD` 双曲线、连续脉冲扫频 |
| **8 步晶圆制造工艺** | 热氧化 → 旋涂光刻胶 → DUV/EUV 光刻 → 刻蚀 → 离子注入 → RTA → 铜大马士革 → CMP | 剖面图逐步演进动画、自动播放 / 单步步进、干法 RIE vs 湿法刻蚀底切对比、DUV 193nm / EUV 13.5nm 切换 |
| **数字逻辑与算术台** | 组合逻辑与时序双稳态布尔求值引擎 | `AND / OR / NAND / XOR / 半加器 / 全加器 / 2选1 MUX / SR 锁存器`、点击开关实时高亮真值表 |
| **时序波形分析器** *(v2.0)* | 上升沿触发状态机采样 | `DFF / TFF / 4 位同步计数器 / 4 位移位寄存器`、逐拍点击修改激励与同步清零 `RST`、自动时钟步进 |

## 快速开始

```bash
git clone https://github.com/faertong123/ic-physics-lab.git
cd ic-physics-lab

npm install
npm run dev      # http://localhost:5174
npm test         # Node 原生 TS 单元测试 (12/12 passing)
npm run build    # TypeScript 类型检查 + Vite 生产构建
```

## 开源生态

- **[faertong123.github.io](https://faertong123.github.io/)** — 个人极客作品集主页
- **[silicon-atlas](https://faertong123.github.io/silicon-atlas/)** — 74 系列引脚图谱、工科计算器、IEEE-754 位检查器与制程时间轴
- **[ic-rag-workbench](https://github.com/faertong123/ic-rag-workbench)** — 可溯源集成电路课程 RAG 知识库问答工作台

## 开源协议

本项目采用 **[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)**（`SPDX-License-Identifier: LicenseRef-MITNC-1.0`）。
