<div align="center">

<img src="docs/assets/banner.jpg" alt="IC Physics Lab Banner" width="100%" />

# IC Physics Lab

**Interactive Semiconductor Physics & CMOS Fabrication Web Simulator**  
Pure client-side physics engine · Zero backend required · Built for IC engineering education

[中文 README](README.md) · [Physics Engine](src/physics/models.ts) · [MITNC-1.0 License](LICENSE)

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=111)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tests](https://img.shields.io/badge/Node_Test-7%2F7_passing-34d399?style=flat-square)
![License](https://img.shields.io/badge/License-MITNC--1.0-f97316?style=flat-square)

</div>

---

## Modules

| Module | Underlying Model | Interactive Controls |
| :--- | :--- | :--- |
| **PN Junction Simulator** | Shockley diode equation, Varshni bandgap law, abrupt-junction depletion formula | 60 fps `<canvas>` carrier drift & E-field arrows, Si/Ge toggle, bias `−5.0..+1.0 V`, temperature `250..400 K`, synced SVG `I-V` plot |
| **CMOS Inverter Lab** | Shichman-Hodges MOSFET model solved via KCL bisection | Live PMOS/NMOS channel strength, crowbar `I_DD` spike, instantaneous power, dual VTC + `I_DD` SVG plot, continuous clock sweep |
| **8-Step Wafer Fab Process** | Thermal oxidation → Photoresist → DUV/EUV Litho → Etch → Ion Implant → RTA → Cu Damascene → CMP | Animated cross-section stepper, Play/Pause, Dry RIE vs Wet isotropic undercut comparison, DUV 193nm / EUV 13.5nm toggle |
| **Digital Logic Bench** | Boolean combinational & bistable SR latch evaluator | `AND`, `OR`, `NAND`, `XOR`, `Half Adder`, `Full Adder`, `2:1 MUX`, `NOR SR Latch` with live highlighted truth tables |

## Quick Start

```bash
git clone https://github.com/faertong123/ic-physics-lab.git
cd ic-physics-lab

npm install
npm run dev      # Start local dev server (http://localhost:5174)
npm test         # Run pure-TS physics unit tests (Node 22.6+ / 24+)
npm run build    # Type-check & build production bundle
```

## Companion Project

- **[ic-rag-workbench](https://github.com/faertong123/ic-rag-workbench)** — Citation-grounded RAG workbench for integrated circuits coursework (FastAPI + Cloudflare Workers BYOK + React).

## License

Released under the **[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)** (`SPDX-License-Identifier: LicenseRef-MITNC-1.0`).
