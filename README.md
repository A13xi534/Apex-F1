# APEX F1 Simulator (2026 Season)

A rich, data-driven **Formula 1 Career & Telemetry Simulator** built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, and **Capacitor 6** (Web & Android APK).

> **Note:** The in-game UI, radio messages, interviews, and lifestyle systems are written in **French**.

---

## Features

### Dual Career Modes (Distinct Gameplay & Features)
- **Driver Career (`F3 → F2 → F1`)**
  - Start in Formula 3, Formula 2, or directly in Formula 1 (11 official 2026 teams).
  - Interactive **Practice & Setup** with race engineer dialogue and 5 chassis/brake balance sliders.
  - **Custom F1 Helmet Studio**: glossy aerodynamic SVG helmet with carbon weave chin, mirrored iridium visor, rear spoiler lip, 6 aero patterns (`Bandes Racing`, `Chevron Aéro`, `Halo Carbone`, `Vague Vitesse`, `Aile Carbone`, `Étoile Apex`), and 6 one-click special editions.
  - **Driving Mini-Games**: `Tour Chrono` and `Boîte 8 & Frein` (compact layout designed to fit cleanly on mobile screens without scrolling).
  - **Driver Personal Life & VIP Pass**: relationship status (customizable partner name), residence city (Monaco, Dubai, London, Lake Como, Geneva, Tokyo), paddock companion/pet (customizable name), signature fashion/watch style, off-track hobbies, 11 per-GP activities (docu-series, Fashion Week, yacht party, cryo spa, fan-zone, padel tournament), 18 staff/luxury items, investments, junior F3/F2 team ownership, and Team Principal reconversion.

- **Manager / Team Principal Career (11 Teams or 12th Custom "My Team")**
  - Calibrated 2026 grid (11 teams, 22 drivers) & 5 power unit suppliers, with full foundation salary & engine deductions in My Team mode.
  - **Technical Director Practice**: 2-car test programs & auto-CFD balance orientation.
  - **Car Livery Studio**: 4 livery patterns, full palette controls, and GP special edition liveries.
  - **Independent Per-Driver Race Tactics**: quick `#1 / #2 / Les 2` car switcher, 4 one-click presets (`Chasse`, `Bouclier`, `Éco Long`, `Libre`), and 6 team orders (`Libre`, `Tenir Pos`, `Laisser Pass.`, `Défendre`, `Undercut`, `Éco Pneus`).
  - **R&D, Contracts, FIA Rookie FP1 Rule, Staff & Finances P&L**, plus **Executive Manager Lifestyle & VIP** (`Vie Manager & VIP`).
  - **Pit Stop Mini-Game**: `Pit Stop 4 Roues` crew sequence drill.

### Shared Simulation, Media & Trophies
- **Live 2D Race Pit Wall**: dynamic weather radar, tire wear/graining/cliff physics, brake temperatures, Safety Car / VSC / Yellow & Red flags, front-wing damage, wheel-to-wheel duels, manual start lights-out mini-game, manual pit stops, and French voice radio.
- **Coherent AI Difficulty (`STANDARD`, `PRO`, `LEGEND`)**: applied consistently across qualifying pace, AI setups, race pace, and overtaking duels.
- **Post-Race Media & Sponsors**: 4-option interviews (including dedicated Manager scenarios on cost cap, driver clashes, and 2026 power units), rumors, social feed, team sponsors, and personal endorsements.
- **20 Career Achievements & 3D SVG Trophy Cabinet**: custom shaded SVG trophies including the **Pirelli-style "Roue" Pole Position Award (`POLE P1`)**, victory cups, podium chalices, fastest lap timers, and championship trophies.
- **Multi-Slot Local Saves**: 3 save slots persisted in `localStorage`, plus JSON export.

---

## Controls & Usability

- **PC Keyboard Shortcuts**
  - **Live Race Pit Wall**: `Space` (Play / Pause), `1` (2D Track), `2` (Cockpit HUD), `3` (Telemetry Charts)
  - **Hub**: `Esc` (Close drawer / modals), `Alt + G` (Start GP Weekend)
- **Mobile & Android**
  - Slim sticky header, slide-over `☰` menu drawer, role-tailored 5-button bottom navigation bar, and touch-friendly controls.

---

## Tech Stack

- **Frontend**: React `^19.0.0`, TypeScript `~5.7.2`, Vite `^6.2.0`
- **Styling**: Tailwind CSS `^4.0.9` (`@tailwindcss/vite`)
- **Charts & Icons**: Recharts `^2.15.0`, Lucide React `^0.469.0`
- **Mobile / Android**: Capacitor `^6.2.4` (`com.apexf1.simulator`)

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- *(Optional, for Android APK)* OpenJDK 17 & Android SDK (`android-34`)

### Install & Run Locally
```bash
npm install
npm run dev
```

### Run Functional Tests
```bash
npx esbuild scripts/functionalTests.ts --bundle --platform=node --format=esm --outfile=scripts/functionalTests.mjs
node scripts/functionalTests.mjs
```

### Production Web Build
```bash
npm run build
npm run preview
```

### Build Android APK (Debug)
```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug --no-daemon   # Windows PowerShell: .\gradlew.bat assembleDebug --no-daemon
```
The compiled debug APK will be located at `android/app/build/outputs/apk/debug/app-debug.apk`. You can upload it as a file attachment on a **GitHub Release** rather than committing binary `.apk` files to git history.

---

## Project Structure

```text
apex-f1-sim/
├── android/                  # Capacitor Android project
├── scripts/
│   └── functionalTests.ts    # Automated functional test suite (12 tests)
├── src/
│   ├── App.tsx               # Root state, phase routing, save/load, callbacks
│   ├── index.css             # Tailwind v4 + broadcast carbon-telemetry theme
│   ├── main.tsx              # Entry point
│   ├── components/           # UI views, studios, pit wall, charts, mini-games
│   ├── data/                 # 2026 teams/drivers, circuits, lifestyle & deep data
│   ├── engine/               # Career, race, quali, media, events & audio engines
│   └── types/
│       └── f1.ts             # Shared TypeScript interfaces & types
├── capacitor.config.ts       # Capacitor config (com.apexf1.simulator)
├── index.html
├── package.json
└── vite.config.ts
```

---

## Disclaimer

This is an unofficial fan-made simulation project created for entertainment purposes. Team names, driver names, and Formula 1 references are used for simulation realism only and belong to their respective trademark owners.
