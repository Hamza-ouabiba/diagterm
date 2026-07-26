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

Add `--json` before a command to receive structured output:

```bash
diagterm --json info
diagterm --json processes --sort memory --limit 5
diagterm --json diagnose
```

The process limit must be between 1 and 100. Sensor availability varies by
operating system and hardware. On Windows, an Administrator terminal can
sometimes expose readings that are unavailable to a normal terminal, but many
systems do not publish CPU temperatures through Windows at all.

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
