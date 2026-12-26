# Changelog

All notable changes to DiagTerm are documented here.

## [Unreleased]

### Added

- Show dependency status, package references and possible cleanup candidates in the storage dialog.
- Detect package sources by operating system, including Windows, macOS, RPM and Pacman inventories.
- Added uninstall command previews and clipboard support for recognized desktop apps.
- Added a searchable disk usage dialog for Debian, Snap and Flatpak packages.
- Added a local web dashboard with live readings, process rankings and health recommendations.
- Added `serve`, `serve --background`, `status` and `stop` with optional custom ports.
- Added a read-only JSON API and a shared stream of system readings.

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
