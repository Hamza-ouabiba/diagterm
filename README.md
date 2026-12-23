# DiagTerm

DiagTerm is a lightweight command-line utility for inspecting system hardware and
diagnosing resource-usage problems from the terminal.

## Features

- CPU, GPU, memory, disk, network, and operating-system information
- CPU temperature reporting when supported
- Battery charge, health-related capacity, and charging status
- Top processes ranked by CPU or memory usage
- Available thermal-sensor readings
- Memory, CPU, temperature, and disk-usage diagnostics
- Live terminal dashboard
- Human-readable colored output and script-friendly JSON

## Requirements

- Node.js 20 or newer

## Installation

```bash
git clone https://github.com/hamza-ouabiba/diagterm.git
cd diagterm
npm install
npm link
```

## Usage

After linking, you can use `diag` as a shortcut for `diagterm`. For example, `diag info` runs `diagterm info`.

```text
diagterm info
diagterm info --live
diagterm cpu
diagterm cpu --temperature
diagterm gpu
diagterm memory
diagterm disk
diagterm os
diagterm network
diagterm battery
diagterm sensors
diagterm processes
diagterm processes --sort memory --limit 5
diagterm diagnose
```

Press `q` or `Ctrl+C` to leave the live dashboard.

Use `--verbose` or `--json` before or after any command. Verbose messages stay out of JSON output and the live dashboard. The live dashboard cannot be combined with `--json`.

```bash
diagterm --json info
diagterm --json processes --sort memory --limit 5
diagterm --json diagnose
```

The process limit must be between 1 and 100. Sensor availability varies by
operating system and hardware. On Windows, an Administrator terminal can
sometimes expose readings that are unavailable to a normal terminal, but many
systems do not publish CPU temperatures through Windows at all.

## Smart diagnosis

```bash
diagterm diagnose
diagterm diagnose --only memory
diagterm diagnose --deep --verbose
diagterm --json diagnose --deep --duration 30 --only cpu
```

The quick check reads each resource once. Use `--only` with `cpu`, `memory`,
`disk` or `temperature` to limit collection and scoring to one resource.

Deep mode samples CPU once per second for 10 seconds by default. Set
`--duration` to 2–300 seconds. A CPU warning requires at least 80% of readings
to reach 85% usage. The CPU bar shows the final reading. Other resources
are checked once at the end, so only the CPU filter supports deep mode.
Use `--verbose` for thresholds and individual readings.

Memory usage excludes available RAM. Swap usage gives context and does
not by itself trigger a warning. When CPU or memory usage triggers a warning,
DiagTerm lists up to three current consumers per affected resource. These
processes may have changed since the earlier samples.

JSON includes `diagnostics.findings` with severity, evidence and recommendations.
Deep reports include `sampling` with raw percentages and summary statistics.
If no selected resource can be measured, health and score are null.

## Development

```bash
npm test
npm run check
```

## Project structure

```text
diagterm/
├── src/
│   ├── commands/       # Commander command registration
│   ├── presenters/     # Console and live-dashboard output
│   ├── services/       # System collection and diagnostic rules
│   ├── utils/          # Pure formatting utilities
│   └── cli.mjs         # CLI construction and error boundary
├── test/               # Unit tests for pure application logic
├── diag.mjs            # Executable entry point
└── package.json
```

The system collector, diagnostic rules, and output presenters are kept separate
so diagnostic behavior can be tested without reading real hardware.
