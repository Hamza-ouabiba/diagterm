# DiagTerm

DiagTerm is a lightweight command-line utility for inspecting system hardware and
diagnosing resource-usage problems from the terminal.

## Why use DiagTerm?

- **Capture a slowdown while it happens.** Sample CPU usage once per second while you reproduce the problem. The report shows the peak, the average, and whether usage stayed high.
- **Give a teammate a repeatable check.** The same command works on Windows, macOS, and Linux. Save the JSON output to attach to a bug report or compare two runs.
- **Watch several resources during a test.** Run `diag serve` and keep the local dashboard open beside your application to see CPU, memory, network activity, and process rankings as you work.
- **Decide what to investigate when disk space runs low.** Open **Storage → View largest apps** to see which installations take up the most space. For Debian and Snap packages, expand **Used by** to see known dependents before removing anything.
- **Feed live readings into your own tools.** With the dashboard running, a local script can request `/api/memory` for the latest memory reading or subscribe to `/api/live` to record changes during a workload.

For example, start this command just before reproducing a slowdown. After 30 seconds, open `cpu-report.json` or share it with the person investigating:

```bash
diag --json diagnose --deep --duration 30 --only cpu > cpu-report.json
```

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

To use the CLI from any directory, install it globally:

```bash
npm i -g diagterm
diag info
```

To install it in a single project:

```bash
npm i diagterm
npx diagterm info
```

### Install from source

```bash
git clone https://github.com/hamza-ouabiba/diagterm.git
cd diagterm
npm install
npm link
```

## Usage

After a global install or `npm link`, you can use either `diag` or `diagterm`. For example, `diag info` runs `diagterm info`.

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

## Web dashboard

![DiagTerm web dashboard on Windows showing CPU and memory history, top processes, system health, and network traffic](docs/images/web-dashboard.png)

Run `diag serve` and open [the dashboard](http://127.0.0.1:3000) in a browser
on the same computer. Press Ctrl+C to stop the foreground server.

```bash
diag serve --background --port 8080
diag status
diag --json status
diag stop
```

Use the URL printed by the command when choosing a custom port. One server
can run per user. Closing the browser leaves the server running. On Unix,
the CLI uses a socket inside the private `~/.diagterm` directory for status
and shutdown. Windows uses a named pipe.

CPU, memory and network refresh every second. Processes, disk usage and temperatures
refresh every five seconds. Battery and graphics refresh every
30 seconds. The activity chart keeps up to five minutes in memory. Pause
freezes the current tab while the server continues collecting. The health
score uses the quick diagnosis rules. Select CPU or memory to rank processes.

The read-only HTTP server listens on IPv4 loopback. Other local programs
and users on this computer may access its data without signing in. Avoid
forwarding the port. Data includes the hostname, process names, PIDs and
mount paths. Command lines are excluded.

- `GET /api/apps` detects package sources on the server computer. Open **Storage → View largest apps** to search by name or filter by size. Results are cached for one minute. Use **Refresh list** after an uninstall. Snap files with additional hard links are marked shared and may stay on disk. Storage shows the net change in available space since opening the tab.
  Linux supports Debian, Snap (including retained revisions), Flatpak, RPM and Pacman. Windows uses registry size estimates and offers exact-name previews when WinGet is detected. macOS measures bundles in `/Applications` and Homebrew formulae, with previews for matching casks and formulae. Other installations and apps without size data may be omitted.
  Filter by dependency status and expand **Used by** to inspect references. Snap checks include bases, connections and declared default providers. Debian checks include installed dependencies, alternatives and virtual packages. Only unreferenced Snap content providers without apps and unreferenced Debian libraries listed by simulated APT autoremove are flagged as possibly unused. These are hints, not removal guarantees. Application indicates the package type. Unknown means dependency evidence is insufficient. Other platforms do not receive unused labels.
  Select **Preview** beside a recognized app to review and copy its uninstall command. A dash means no command is offered. Commands only run if you execute them in a terminal. Review dependencies and back up app data first.
- `GET /api` returns the latest combined JSON snapshot.
- `GET /api/live` streams snapshots as server-sent events.
- `GET /api/<resource>` returns one of `overview`, `cpu`, `memory`, `network`,
  `disks`, `processes`, `gpu`, `sensors`, `battery` or `diagnose`.
  Some readings may be missing during startup or unavailable on your hardware.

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
Use `--verbose` to see each CPU sample as it is collected. With `--json --verbose`, progress goes to stderr, so you can watch the run while saving the JSON report:

```bash
diag --json diagnose --deep --duration 30 --only cpu -v > cpu-report.json
```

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
│   ├── server/         # Local web server and shared resource monitor
│   ├── web/            # Browser dashboard assets
│   ├── services/       # System collection and diagnostic rules
│   ├── utils/          # Pure formatting utilities
│   └── cli.mjs         # CLI construction and error boundary
├── test/               # Unit tests for pure application logic
├── diag.mjs            # Executable entry point
└── package.json
```

The system collector, diagnostic rules, and output presenters are kept separate
so diagnostic behavior can be tested without reading real hardware.
