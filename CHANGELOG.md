# Changelog

All notable changes to DiagTerm are documented here.

## [Unreleased]

### Added
- Added timed CPU sampling with `diagnose --deep` and `--duration`.
- Added focused checks with `--only` and detailed output with `--verbose`.
- Included process evidence, severity and recommendations in diagnostic reports.

### Changed
- Calculate diagnostic memory usage from available RAM and show swap usage.
- Account for CPU load when recommending how to investigate high temperatures.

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
