# Changelog

All notable changes to DiagTerm are documented here.

## [Unreleased]

## [1.3.0] - 2026-12-26

### Added

- Launch a local browser dashboard with `diag serve`. Choose a port with `--port`, run it in the background with `--background`, and use `diag status` or `diag stop` to manage it.
- Monitor CPU, memory, network, disks, sensors, battery and graphics. View up to five minutes of activity, pause an individual tab, rank processes by CPU or memory, and see a health score with recommendations.
- Read a combined snapshot at `/api`, query individual resources at `/api/<resource>`, or subscribe to live updates at `/api/live`. Open dashboard tabs share the same readings.
- Open **Storage → View largest apps** to search installed software and filter by size or dependency status. Refresh the cached inventory after removing an app and track the change in available disk space since opening the tab. The inventory is also available at `/api/apps`.
- Inspect installed sizes from the Windows registry, macOS application bundles and Homebrew, and Debian, Snap, Flatpak, RPM and Pacman on Linux. Snap size reporting includes retained revisions and identifies shared files.
- Expand **Used by** to inspect Debian and Snap package references. The dashboard flags possible cleanup candidates when dependency evidence supports it and identifies protected packages and shared runtimes.
- Preview and copy uninstall commands for recognized packages, including supported WinGet and Homebrew entries. The user runs the command separately.

### Changed

- Reorganized CLI, service and dashboard code and standardized formatting across the project.

## [1.2.0] - 2026-12-23

### Added

- Added timed CPU sampling with `diagnose --deep` and `--duration`.
- Added focused checks with `--only` and detailed output with `--verbose`.
- Included process evidence, severity and recommendations in diagnostic reports.
- Added `diag` as a shortcut for `diagterm`.
- Made `--verbose` available across commands without adding log messages to JSON output.

### Changed

- Calculate diagnostic memory usage from available RAM and show swap usage.
- Account for CPU load when recommending how to investigate high temperatures.
- Centralized CLI options and logging.

## [1.1.1] - 2026-12-23

### Fixed

- Restored global JSON output support.
- Fixed CPU temperature display units.
- Fixed invalid process limit validation.
- Fixed broken presenter test imports.

### Changed

- Centralized CLI versioning in package.json.

### Added

- Six regression tests covering CLI and output behavior.
