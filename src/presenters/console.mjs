import chalk from "chalk";
import format from "../utils/format.mjs";
import logger from "../utils/logger.mjs";

const consolePresenter = {};
const { log } = logger;

consolePresenter.displayJson = function(data) {
    log(JSON.stringify(data, null, 2));
}

consolePresenter.displayResult = function(data, options = {}) {
    if (options.json) {
        consolePresenter.displayJson(data);
    } else if (Array.isArray(data?.processes)) {
        consolePresenter.displayProcesses(data);
    } else {
        consolePresenter.displayInfo(data);
    }
};

consolePresenter.displayInfo = function(data) {
    if (data === null || typeof data !== "object") {
        log(consolePresenter.formatValue("", data));
        return;
    }
    const sections = Object.entries(data);
    sections.forEach(([key, value], index) => {
        if (index > 0) log("");
        consolePresenter.printSection(key, value);
    });
}

consolePresenter.printSection = function(key, value, level = 0) {
    const indent = "  ".repeat(level);
    const count = Array.isArray(value) ? ` (${value.length})` : "";
    log(`${indent}${chalk.cyanBright.bold(`${consolePresenter.formatLabel(key)}${count}`)}`);
    log(`${indent}${chalk.dim("─".repeat(Math.max(12, consolePresenter.formatLabel(key).length + count.length)))}`);

    if (Array.isArray(value)) {
        if (value.length === 0) {
            log(`${indent}${chalk.dim("  None detected")}`);
            return;
        }
        if (value.every((item) => item === null || typeof item !== "object")) {
            log(`${indent}  ${value.map((item) => consolePresenter.formatValue(key, item)).join(", ")}`);
            return;
        }
        value.forEach((item, index) => {
            log(`${indent}${chalk.yellowBright(`  #${index + 1}`)}`);
            consolePresenter.printObject(item, level + 2);
            if (index < value.length - 1) log("");
        });
        return;
    }
    if (value !== null && typeof value === "object") {
        consolePresenter.printObject(value, level + 1);
    } else {
        log(`${indent}  ${consolePresenter.formatValue(key, value)}`);
    }
}

consolePresenter.printObject = function(object, level) {
    const entries = Object.entries(object);
    const scalarEntries = entries.filter(([, value]) =>
        value === null || typeof value !== "object");
    const labelWidth = Math.max(0, ...scalarEntries.map(([key]) => consolePresenter.formatLabel(key).length));
    const indent = "  ".repeat(level);

    for (const [key, value] of entries) {
        if (Array.isArray(value)) {
            const label = consolePresenter.formatLabel(key);
            if (value.some((item) => item !== null && typeof item === "object")) {
                log(`${indent}${chalk.whiteBright(`${label} (${value.length})`)}`);
                value.forEach((item, index) => {
                    log(`${indent}${chalk.yellowBright(`  #${index + 1}`)}`);
                    consolePresenter.printObject(item, level + 2);
                    if (index < value.length - 1) log("");
                });
            } else {
                const content = value.length
                    ? value.map((item) => consolePresenter.formatValue(key, item)).join(", ")
                    : chalk.dim("None");
                log(`${indent}${chalk.dim(label.padEnd(labelWidth))}  ${content}`);
            }
        } else if (value !== null && typeof value === "object") {
            log(`${indent}${chalk.whiteBright(consolePresenter.formatLabel(key))}`);
            consolePresenter.printObject(value, level + 1);
        } else {
            const label = consolePresenter.formatLabel(key).padEnd(labelWidth);
            log(`${indent}${chalk.dim(label)}  ${consolePresenter.formatValue(key, value)}`);
        }
    }
}

consolePresenter.formatLabel = function(key) {
    const label = String(key)
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
    return label.replace(/\b(Cpu|Gpu|Os|Ip|Mac|Pid|Uuid|Ram)\b/g,
        (word) => word.toUpperCase());
}

consolePresenter.formatValue = function(key, value) {
    if (value === null || value === undefined || value === "") return chalk.dim("Unavailable");
    if (typeof value === "boolean") return value ? chalk.green("Yes") : chalk.yellow("No");
    const normalizedKey = key.toLowerCase();
    if (typeof value === "number") {
        if (normalizedKey.includes("size")) return format.formatBytes(value);
        if (normalizedKey.includes("capacity")) return `${value} mWh`;
        if (normalizedKey.includes("celsius") || normalizedKey.includes("temperature")) {
            return `${value.toFixed(1)} °C`;
        }
        if (normalizedKey.includes("percent")) return `${value.toFixed(1)}%`;
        if (normalizedKey.includes("speed")) return `${value} MHz`;
        if (normalizedKey.includes("minutes")) return `${value} min`;
    }
    return String(value);
}

consolePresenter.displayProcesses = function(data) {
    log(chalk.cyanBright.bold(`TOP PROCESSES — BY ${data.sortedBy.toUpperCase()}`));
    log(chalk.dim("─".repeat(72)));
    if (data.processes.length === 0) {
        log(chalk.dim("No process information is available."));
        return;
    }
    const rows = data.processes.map((process) => ({
        pid: String(process.pid),
        name: process.name || "Unknown",
        cpu: `${Number(process.cpuPercent || 0).toFixed(1)}%`,
        memory: `${Number(process.memoryPercent || 0).toFixed(1)}%`,
        state: process.state || "—"
    }));
    const widths = {
        pid: Math.max(3, ...rows.map((row) => row.pid.length)),
        name: Math.min(32, Math.max(4, ...rows.map((row) => row.name.length))),
        cpu: Math.max(5, ...rows.map((row) => row.cpu.length)),
        memory: Math.max(6, ...rows.map((row) => row.memory.length))
    };
    log(chalk.dim(
        `${"PID".padEnd(widths.pid)}  ${"NAME".padEnd(widths.name)}  ` +
        `${"CPU".padStart(widths.cpu)}  ${"MEMORY".padStart(widths.memory)}  STATE`
    ));
    rows.forEach((row) => {
        const name = row.name.length > widths.name
            ? `${row.name.slice(0, widths.name - 1)}…` : row.name;
        log(
            `${row.pid.padEnd(widths.pid)}  ${name.padEnd(widths.name)}  ` +
            `${row.cpu.padStart(widths.cpu)}  ${row.memory.padStart(widths.memory)}  ${row.state}`
        );
    });
}

consolePresenter.progressBar = function(value, label) {
    const percentage = format.clampPercentage(value);
    const width = 30;
    const filled = Math.floor((percentage * width) / 100);
    const text = `[${"█".repeat(filled)}${" ".repeat(width - filled)}] ${percentage.toFixed(1)}% ${label}`;
    return percentage <= 30 ? chalk.greenBright(text)
        : percentage <= 70 ? chalk.yellowBright(text) : chalk.red(text);
}

consolePresenter.displayDiagnostics = function(snapshot, result) {
    log(chalk.whiteBright("Running diagnostics...\n"));
    log(consolePresenter.progressBar(snapshot.memory.percentUsed, "RAM"));
    log(consolePresenter.progressBar(snapshot.cpu.percentUsed, "CPU Usage"));
    if (snapshot.cpu.temperature === null) {
        log("CPU temperature not available on this system.");
    } else {
        log(consolePresenter.progressBar(snapshot.cpu.temperature, "CPU Temp"));
    }
    snapshot.disks.forEach((disk) =>
        log(consolePresenter.progressBar(disk.percentUsed, `Disk ${disk.fileSystem}`)));

    log(chalk.whiteBright("\nSummary:"));
    if (result.healthy) log(chalk.greenBright("✔ No resource issues detected"));
    result.issues.forEach((issue) => log(chalk.red(`⚠ ${issue}`)));
    if (result.suggestions.length) {
        log(chalk.whiteBright("\nSuggestions:"));
        result.suggestions.forEach((suggestion) => log(`• ${suggestion}`));
    }
    log(chalk.whiteBright(`\nSystem Health Score: ${result.score} / 10`));
    log(chalk.whiteBright(`Status: ${result.status}\n`));
}

export default consolePresenter;
