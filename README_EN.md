<div align="center">

<img src="docs/assets/banner.jpg" alt="IC Physics Lab Banner" width="100%" />

# IC Physics Lab v2.0

**Interactive Semiconductor Physics, Fabrication & Timing Web Simulator**  
Pure client-side physics engine · Zero backend required · Built for IC engineering education

[Live Demo](https://faertong123.github.io/ic-physics-lab/) · [中文 README](README.md) · [Physics Engine](src/physics/models.ts) · [MITNC-1.0 License](LICENSE)

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=111)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tests](https://img.shields.io/badge/Node_Test-12%2F12_passing-34d399?style=flat-square)
![Pages](https://img.shields.io/badge/GitHub_Pages-Live-f97316?style=flat-square&logo=githubpages&logoColor=white)
![License](https://img.shields.io/badge/License-MITNC--1.0-f97316?style=flat-square)

</div>

---

## Modules (6 Interactive Labs)

| Module | Underlying Model | Interactive Controls |
| :--- | :--- | :--- |
| **PN Junction Simulator** | Shockley diode equation, Varshni bandgap law, abrupt-junction depletion | 60 fps `<canvas>` carrier drift & E-field arrows, Si/Ge toggle, bias `−5.0..+1.0 V`, temperature `250..400 K`, synced `I-V` plot |
| **MOSFET Channel Pinch-Off** *(v2.0)* | Square-law + channel-length modulation (CLM) | NMOS/PMOS toggle, live tapered/pinched-off inversion layer cross-section, 6-curve `ID–VDS` family plot & saturation locus |
| **CMOS Inverter Lab** | Shichman-Hodges MOSFET model solved via KCL bisection | Live PMOS/NMOS channel strength, crowbar `I_DD` spike, dual VTC + `I_DD` SVG plot, continuous clock sweep |
| **8-Step Wafer Fab Process** | Thermal oxide → PR → DUV/EUV Litho → Etch → Implant → RTA → Cu Damascene → CMP | Animated cross-section stepper, Play/Pause, Dry RIE vs Wet undercut, DUV 193nm / EUV 13.5nm |
| **Digital Logic Bench** | Boolean combinational & bistable SR latch evaluator | `AND / OR / NAND / XOR / Half Adder / Full Adder / 2:1 MUX / NOR SR Latch` with live truth tables |
| **Timing Waveform Analyzer** *(v2.0)* | Rising-edge sequential state machine | `DFF / TFF / 4-Bit Counter / 4-Bit Shift Register`, clickable per-cycle `IN`/`RST` bits, clock stepping |

## Quick Start

```bash
git clone https://github.com/faertong123/ic-physics-lab.git
cd ic-physics-lab

npm install
npm run dev      # http://localhost:5174
npm test         # Node native TS unit tests (12/12 passing)
npm run build    # Type-check & Vite build
```

## License

Released under **[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)** (`SPDX-License-Identifier: LicenseRef-MITNC-1.0`).
