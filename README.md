# DiagTerm

**DiagTerm** is a lightweight command-line utility that lets you inspect your system hardware specifications and diagnose performance issues directly from the terminal.

It provides quick access to CPU, GPU, memory, disk, network, and operating system information, along with system diagnostics to help identify potential problems.

DiagTerm is designed to be fast, simple, and developer-friendly.

---

# Features

### System Information

* View full system specifications
* CPU information
* GPU information
* Memory (RAM) information
* Disk information
* Network information
* Operating system information

### Diagnostics

* Basic system diagnostics
* Performance issue detection
* Resource usage analysis

### CLI Experience

* Simple command structure
* Fast terminal output
* Lightweight and minimal dependencies

---

# Installation

## Clone the repository

```bash
git clone https://github.com/yourusername/diagterm.git
cd diagterm
```

## Install dependencies

```bash
npm install
```

## Run locally

```bash
npm link
```

---

# Usage

DiagTerm provides multiple commands to inspect your system.

## View all system specifications

```bash
diagterm info
```

Example output:

```
cpu:
  model => Intel-Core™ i7-10750H
  cores => 12
  cache:
    l1d => 192
    l1i => 192
    l2 => 1572864
    l3 => 12582912
2 rams:
  [0]
    type => DDR4
    manufacturer => Kingston
    clockSpeed => 2933 MHz
  [1]
    type => DDR4
    manufacturer => Kingston
    clockSpeed => 2933 MHz
2 disks:
  [0]
    name => SAMSUNG MZVLB256HBHQ-000L2
    type => SSD
    size => 238.47 GB
  [1]
    name => WDC WD10SPZX-08Z10
    type => HD
    size => 931.51 GB
```

---

# Commands

## System Overview

### Show full system specs

```bash
diagterm info
```

Displays a summary of your system hardware and operating system.

---

## CPU Information

```bash
diagterm cpu
```

Displays information about the system processor.

### Show CPU temperature

```bash
diagterm cpu --temperature
```

---

## GPU Information

```bash
diagterm gpu
```

Displays information about the system graphics processor.

---

## Memory Information

```bash
diagterm memory
```

Shows installed RAM and memory usage.

---

## Disk Information

```bash
diagterm disk
```

Displays disk information including storage devices and capacity.

---

## Operating System Information

```bash
diagterm os
```

Shows details about the installed operating system.

---

## Network Information

```bash
diagterm network
```

Displays information about network interfaces and connectivity.

---

## System Diagnostics

```bash
diagterm diagnose
```

Runs system diagnostics to analyze performance and detect potential issues.

Example:

```
Running diagnostics...

✔ CPU usage normal
⚠ Memory usage high
✔ Disk health good
✔ Network stable

System Health Score: 8.1 / 10
```

---

# Project Structure

```
diagterm/
│
├── commands/
│   ├── info.mjs
│   ├── diagnose.mjs
│   ├── util.mjs
│   └── global.mjs
│
├── diag.mjs
├── package.json
└── README.md
```

---

# Roadmap

Planned features for future releases:

### Monitoring

* Real-time system usage
* Live resource monitoring
* ASCII usage graphs
* Top processes viewer

### Hardware

* Battery information
* Full temperature monitoring
* Disk health (SMART) checks

### Diagnostics

* Advanced performance analysis
* Bottleneck detection
* Automatic optimization suggestions
* System health scoring

### Performance Tools

* CPU benchmarks
* Disk read/write benchmarks
* Memory performance tests

### Output Improvements

* Colored CLI output
* Progress indicators
* Formatted tables
* System dashboard

### Advanced Tools

* `diagterm doctor` automatic issue detection
* `diagterm dashboard` system overview
* gaming performance diagnostics

---

# Example Workflow

Check your system:

```bash
diagterm info
```

Inspect CPU:

```bash
diagterm cpu
```

Run diagnostics:

```bash
diagterm diagnose
```

---

# Contributing

Contributions are welcome.

If you'd like to contribute:

1. Fork the repository
2. Create a feature branch
3. Submit a pull request

---
