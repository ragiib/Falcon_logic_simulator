# Digital Logic Simulator

A free, browser-based digital logic circuit simulator for building and testing binary logic circuits with live signal propagation, combinational and sequential blocks, truth-table generation, and timing diagrams.

## Features

- Drag-and-drop logic gates (`AND`, `OR`, `NOT`, `NAND`, `NOR`, `XOR`, `XNOR`) with IEEE/ANSI symbols
- Interactive wiring with single-driver input checks, multi-fanout outputs, and live signal coloring
- Instant (settled combinational) and step-by-step simulation modes with play/pause and manual or automatic clock control
- Truth-table generator for combinational circuits with live row highlighting, click-to-apply inputs, and CSV export
- Multi-channel timing diagram recorder for switches, clocks, and LEDs with step markers and CSV/JSON export
- Combinational blocks (Multiplexer, Demultiplexer, Decoder, Priority Encoder, Comparator) and Half/Full Adder templates
- Sequential components (Clock, D/SR/JK/T Flip-Flops, Register, Shift Register, Counter)
- Multi-step Undo/Redo across edits, moves, and deletions
- Customizable canvas view settings (snap to grid, 8/16/32 px grid size, grid dots, wire styles, minimap) and keyboard-shortcuts help dialog (`?`)
- Save/Load local browser library, JSON Import/Export, and automatic session recovery via autosave
- Built-in Examples gallery with 12 ready-to-run circuits

## Getting started

```bash
npm install
npm run dev
```

Other available commands:

```bash
npm run build     # Typecheck and create the production bundle in dist/
npm run preview   # Preview the production build locally
npm test          # Run the Vitest test suite
npm run typecheck # Run TypeScript typechecking
npm run lint      # Run Oxlint
```

## Keyboard shortcuts

| Shortcut                           | Action                                  |
| ---------------------------------- | --------------------------------------- |
| `Ctrl/Cmd+Z`                       | Undo                                    |
| `Ctrl/Cmd+Shift+Z` or `Ctrl/Cmd+Y` | Redo                                    |
| `Ctrl/Cmd+C`                       | Copy selected components                |
| `Ctrl/Cmd+V`                       | Paste copied components                 |
| `Ctrl/Cmd+D`                       | Duplicate selected components           |
| `Ctrl/Cmd+A`                       | Select all components                   |
| `Ctrl/Cmd+S`                       | Save current circuit to browser library |
| `Delete` / `Backspace`             | Delete selected components or wires     |
| `?`                                | Open keyboard shortcuts help            |

## How it works

A pure TypeScript simulation engine (`src/engine`) compiles the circuit graph and evaluates components using synchronous unit-delay simulation, where every element reads previous-tick inputs and updates outputs and internal states simultaneously. Circuit documents, validation schemas, and templates live in `src/model`, while Zustand stores (`src/store`) manage the document, ephemeral simulation signals, undo history, and UI state. The interactive node-and-wire canvas is rendered with React Flow (`@xyflow/react`) without storing runtime signal values in node data.

## Limitations

- Digital binary signals only (`0` and `1`); no analog, tri-state, or high-impedance modeling
- Single-bit wires only (multi-bit components expose individual bit pins such as `D0..D3` and `Q0..Q3`)
- Idealized synchronous unit-delay timing without physical gate propagation delays or setup/hold checks
- Persistence and autosave stay local to your browser's `localStorage` (use Export JSON to share or back up circuits)

## Deployment

This repository includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) configured to build and publish `dist/` to GitHub Pages with relative asset paths (`base: './'`).

1. Create a GitHub repository.
2. Push this project to the `main` branch.
3. In the GitHub repository, open **Settings -> Pages** and choose **GitHub Actions** as the source.

## Project structure

- `src/engine` - Pure TypeScript simulation engine, component registry, and truth-table generator
- `src/model` - Circuit schema, migrations, serialization, templates, examples, and pure circuit/timing helpers
- `src/store` - Zustand stores (`circuitStore`, `simStore`, `uiStore`, `historyStore`, `persistenceStore`, `circuitLibrary`, `toastStore`, `truthTableStore`, `timingStore`)
- `src/features` - Feature panels and canvas (`canvas`, `palette`, `inspector`, `library`, `examples`, `truthTable`, `timing`)
- `src/components` - Shared UI primitives and application shell
- `src/lib` - Utility helpers (IDs, file download/naming, theme hook)
- `public` - Static assets (`favicon.svg`, `icons.svg`, `404.html`)
