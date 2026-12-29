# Refract: Magnetic Railways

A 2D magnetic railway puzzle & physics game built with HTML5 Canvas, CSS3, and Vanilla JavaScript.

## Overview

In **Refract: Magnetic Railways**, players route high-speed magnetic trains across modular track grids, using electromagnetic polarity switches and refractive prism junctions to guide carriages safely to their destinations.

## Tech Stack

- **HTML5** (Canvas & semantic UI overlay)
- **CSS3** (Custom properties, keyframe animations, responsive layout)
- **JavaScript (ES6+ Modules)** (Modular game loop, state management, and rendering)

## Folder Structure

```text
refract-magnetic-railways/
├── index.html          # Main entry point & loading screen / game canvas layout
├── README.md           # Project documentation
├── .gitignore          # Git ignore rules
├── css/
│   └── style.css       # Core styles, theme variables, and loading screen animations
├── js/
│   ├── config.js       # Game constants, color palette, and configuration
│   ├── game.js         # Core game loop, viewport scaling, and input handling
│   ├── main.js         # Entry point, loading sequence, and main menu controller
│   ├── audio/
│   │   └── soundEngine.js  # Web Audio synth for background music & game SFX
│   └── railway/
│       ├── trackData.js    # Connected straight, curved, and junction track graph
│       ├── environment.js  # Background elements, surroundings, tracks, and stations renderer
│       ├── junctions.js    # Interactive magnetic junctions driven by active polarity
│       ├── magnetics.js    # Magnetic field emitters, polarity influence, and flux tethers
│       ├── polarity.js     # Positive/negative polarity indicators & component interactions
│       ├── splitter.js     # Magnetic refraction splitter & weaker directional route selection
│       ├── switching.js    # Interactive switch levers, route highlighting & change feedback
│       ├── obstacles.js    # Overload barriers and polarity-keyed hazard gates
│       ├── collision.js    # Cargo, boundary & obstacle collision detection + impact effects
│       ├── score.js        # Delivery rewards, puzzle bonuses, high score & popups
│       ├── levels.js       # Level 01–05 puzzle setups, destinations & completion flow
│       └── cargo.js        # Magnetic cargo shuttle traversal along connected tracks
└── assets/
    ├── audio/          # Sound effects and ambient tracks
    ├── fonts/          # Custom typography (if added)
    └── images/         # Sprites, tiles, and UI graphics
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

- [x] **Phase 01 — Project Setup**: Folder structure, base HTML/CSS/JS files, README, and initial loading screen.
- [x] **Phase 02 — Main Menu**: Professional main menu with Play, Instructions, Settings, and Exit options, custom typography, animated background, and smooth hover animations.
- [x] **Phase 03 — Game Environment**: Polished 2D railway game environment with railway surroundings, stations, background elements, and responsive game canvas.
- [x] **Phase 04 — Railway Track System**: Connected straight tracks, curved tracks, and interactive junctions supporting continuous cargo movement.
- [x] **Phase 05 — Cargo Movement**: Smooth bidirectional cargo movement along connected tracks with acceleration/braking, movement controls (keyboard & HUD), direction handling, and wake/levitation animations.
- [x] **Phase 06 — Magnetic Influence**: Interactive magnetic field emitters (`M-01`–`M-04`) with `N`/`S`/`OFF` polarity, concentric field & flux tether rendering, and direction/junction control.
- [x] **Phase 07 — Magnetic Splitting**: Refractive prism splitter dividing one strong magnetic influence into three weaker directional beams (`Outer 40%`, `Central 35%`, `Refract Rev 25%`) with route selection.
- [x] **Phase 08 — Polarity System**: Positive (`+`) and negative (`-`) polarity across stations, coils, and cargo with polarity indicators and directional attract/repel interactions.
- [x] **Phase 09 — Magnetic Junctions**: Interactive magnetic junctions (`J-01`, `J-02`) whose railway branch routing dynamically depends on active magnetic polarity (`ATTRACT → Outer Loop`, `REPEL → Central Line`).
- [x] **Phase 10 — Railway Switching**: Interactive switch levers at junctions, HUD switch controls (`J`/`K`), full-branch route highlighting, and floating route-change feedback.
- [x] **Phase 11 — Level 1**: Beginner-friendly railway puzzle (`First Magnetic Transit`) routing cargo from North Depot to Prism Refinery using basic movement and magnetic direction controls.
- [x] **Phase 12 — Level 2**: Multi-junction puzzle (`Polarity Cascade`) adding junction `J-03`, the Relay Bay spur, and coordinated magnetic coil (`M-03`) + junction (`J-03`) routing.
- [x] **Phase 13 — Level 3**: Multi-splitter route challenge (`Prism Nexus`) with three active magnetic splitting points (`PRISM-01`, `PRISM-02`, `PRISM-03`) and sequential destinations (`Prism Refinery` → `Central Relay Bay`).
- [x] **Phase 14 — Level 4**: Complex railway layout (`Hyperbolic Nexus`) with `J-04` Inner Cross-Bridge, overload barriers, polarity-keyed gates, and multi-stage polarity-dependent routing.
- [x] **Phase 15 — Level 5**: Final challenging puzzle (`Grand Refractive Convergence`) combining 3 magnetic splitting points, dual polarity gates, overload barriers, and multi-junction switching across 3 sequential destinations.
- [x] **Phase 16 — Collision System**: Collision detection for cargo units, railway sector boundaries, and track obstacles/polarity gates with impact visuals, failure messages, and instant restart functionality.
- [x] **Phase 17 — Score System**: Points for successful cargo deliveries, live score/best/cleared progress HUD, destination progress bar, level completion reward breakdown with rank (`S`/`A`/`B`), persistent high score (`localStorage`), and floating score popups.
- [x] **Phase 18 — Sound and Animations**: Web Audio ambient maglev music & SFX (switching, polarity, prism split, delivery, level complete, collision), orbital magnetic flux sparks, cargo speed trails, and animated rail energy pulses.
- [x] **Phase 19 — UI Improvements**: Responsive cross-screen layout (desktop, tablet, mobile), dedicated Level Select modal with cleared status, polished Instructions with shortcut badges, and improved HUD/feedback.
