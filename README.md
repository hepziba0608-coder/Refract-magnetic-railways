# Refract: Magnetic Railways

A 2D magnetic railway puzzle & physics game built with HTML5 Canvas, CSS3, and Vanilla JavaScript (ES6+ Modules).

## Overview

In **Refract: Magnetic Railways**, players guide high-speed magnetic cargo shuttles across a connected 2D railway network featuring straight tracks, curved tracks, polarity-driven junctions, refractive magnetic splitters, and trackside hazard gates.

## Key Features

- **Loading Screen & Main Menu**: Animated magnetic rail loading sequence, responsive Main Menu with **Play**, **Level Select**, **Instructions**, **Settings** (persisted in `localStorage`), and **Exit**.
- **2D Railway Environment**: HiDPI responsive `<canvas>` with sector backdrops, alignment grid, stations (**North Cargo Depot**, **Prism Refinery**, **South Terminal**), magnetic field pylons, and signal beacons.
- **Connected Bidirectional Track System**: Straight tracks, quadratic Bezier curves, and 4 interactive junctions (`J-01`, `J-02`, `J-03`, `J-04`) including the Central Line and Inner Cross-Bridge.
- **Magnetic Polarity & Splitting**:
  - Positive (`+`) and Negative (`-`) polarity across cargo, stations, coils, and junctions (**Opposite = Attract**, **Like = Repel**).
  - Up to 3 refractive magnetic splitting prisms (`PRISM-01`, `PRISM-02`, `PRISM-03`) dividing incoming magnetic influence into weaker directional beams.
- **Obstacles & Collision System**: Overload Block barriers, Polarity-Keyed Gates, sector boundary checks, impact shockwaves, and instant level restart.
- **5 Progressive Levels**:
  1. **Level 01 — First Magnetic Transit**: Beginner routing from North Depot to Prism Refinery.
  2. **Level 02 — Polarity Cascade**: Coordinated magnetic coil (`M-03`) and junction (`J-03`) routing to Central Relay Bay.
  3. **Level 03 — Prism Nexus**: Multi-splitter route challenge across `PRISM-01`–`PRISM-03` with sequential destinations.
  4. **Level 04 — Hyperbolic Nexus**: Complex `J-04` Cross-Bridge layout with Overload Block & Polarity Gate (`REQ -`).
  5. **Level 05 — Grand Refractive Convergence**: Final puzzle combining 3 splitters, dual polarity gates, overload barrier, and 3 sequential destinations.
- **Scoring & Audio**: Delivery points, completion/speed/clean-run bonuses, `S`/`A`/`B` rank badges, persistent high score, and Web Audio API synthesized background music & sound effects.

## Controls

| Input | Action |
| --- | --- |
| **Click Junction / Switch Lever** | Toggle junction polarity or switch branch |
| **Click `M-02`–`M-04` Coil** | Cycle coil polarity (`+` / `-` / `OFF`) |
| **Click `PRISM` Split Badge** | Select refracted split route |
| **`Space`** | Pause / Resume cargo shuttle |
| **`R`** | Reverse cargo direction |
| **`P`** | Flip cargo shuttle polarity (`+` / `-`) |
| **`J` / `K`** | Switch junction `J-01` / `J-02` route |
| **`Q` / `W` / `E`** | Cycle `PRISM-01` / `PRISM-02` / `PRISM-03` split route |
| **`1` / `2` / `3`** | Set speed preset (Slow / Cruise / Boost) |
| **`F` / `M` / `Esc`** | Toggle fields / Toggle audio / Return to Main Menu |

## Folder Structure

```text
refract-magnetic-railways/
├── index.html              # Entry point, loading screen, menus, modals & game HUD
├── README.md               # Project documentation
├── .gitignore              # Git ignore rules
├── css/
│   └── style.css           # Responsive styles, animations, modals & HUD layout
├── js/
│   ├── config.js           # Game constants, version, and default settings
│   ├── game.js             # Core game loop, viewport scaling, and input controller
│   ├── main.js             # Loading sequence, main menu, level select & settings
│   ├── audio/
│   │   └── soundEngine.js  # Web Audio synth for background music & game SFX
│   └── railway/
│       ├── trackData.js    # Bidirectional track graph, curves, stations & junctions
│       ├── environment.js  # Background elements, surroundings, tracks & stations renderer
│       ├── cargo.js        # Smooth cargo physics, hover, speed trails & wake particles
│       ├── magnetics.js    # Magnetic field emitters, polarity influence & flux tethers
│       ├── splitter.js     # Magnetic refraction splitters & directional route selection
│       ├── polarity.js     # Positive/negative polarity indicators & component links
│       ├── junctions.js    # Polarity-dependent interactive junctions
│       ├── switching.js    # Switch levers, active route highlights & change callouts
│       ├── obstacles.js    # Overload barriers and polarity-keyed hazard gates
│       ├── collision.js    # Boundary, obstacle & cargo collision detection + impact FX
│       ├── score.js        # Delivery rewards, puzzle bonuses, high score & popups
│       └── levels.js       # Level 01–05 definitions, progression & destination beacons
└── assets/
    ├── audio/              # Audio assets folder
    ├── fonts/              # Custom typography folder
    └── images/             # Image assets folder
```

## Getting Started

Because the project uses ES Modules (`type="module"`), serve the directory over a local HTTP server:

```bash
# Using Python
python -m http.server 8080

# Or using Node.js (npx)
npx serve .
```

Then open `http://localhost:8080` in your browser.

## Development Phases

- [x] **Phase 01 — Project Setup**
- [x] **Phase 02 — Main Menu**
- [x] **Phase 03 — Game Environment**
- [x] **Phase 04 — Railway Track System**
- [x] **Phase 05 — Cargo Movement**
- [x] **Phase 06 — Magnetic Influence**
- [x] **Phase 07 — Magnetic Splitting**
- [x] **Phase 08 — Polarity System**
- [x] **Phase 09 — Magnetic Junctions**
- [x] **Phase 10 — Railway Switching**
- [x] **Phase 11 — Level 1**
- [x] **Phase 12 — Level 2**
- [x] **Phase 13 — Level 3**
- [x] **Phase 14 — Level 4**
- [x] **Phase 15 — Level 5**
- [x] **Phase 16 — Collision System**
- [x] **Phase 17 — Score System**
- [x] **Phase 18 — Sound and Animations**
- [x] **Phase 19 — UI Improvements**
- [x] **Phase 20 — Final Testing and Documentation**
