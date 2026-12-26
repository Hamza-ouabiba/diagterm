import options from "../utils/options.mjs";
import chalk from "chalk";
import format from "../utils/format.mjs";
import logger from "../utils/logger.mjs";

const consolePresenter = {};

consolePresenter.displayJson = function (data) {
    logger.log(JSON.stringify(data, null, 2));
};

consolePresenter.displayResult = function (data, settings = options) {
    if (settings.json) {
        consolePresenter.displayJson(data);
    } else if (Array.isArray(data?.processes)) {
        consolePresenter.displayProcesses(data);
    } else {
        consolePresenter.displayInfo(data);
    }
};

consolePresenter.displayInfo = function (data) {
    if (data === null || typeof data !== "object") {
        logger.log(consolePresenter.formatValue("", data));
        return;
    }
    const sections = Object.entries(data);
    sections.forEach(([key, value], index) => {
        if (index > 0) {
            logger.log("");
        }
        consolePresenter.printSection(key, value);
    });
};

consolePresenter.printSection = function (key, value, level = 0) {
    const indent = "  ".repeat(level);
    const count = Array.isArray(value) ? ` (${value.length})` : "";
    logger.log(
        `${indent}${chalk.cyanBright.bold(`${consolePresenter.formatLabel(key)}${count}`)}`
    );
    logger.log(
        `${indent}${chalk.dim("─".repeat(Math.max(12, consolePresenter.formatLabel(key).length + count.length)))}`
    );

    if (Array.isArray(value)) {
        if (value.length === 0) {
            logger.log(`${indent}${chalk.dim("  None detected")}`);
            return;
        }
        if (value.every(item => item === null || typeof item !== "object")) {
            logger.log(
                `${indent}  ${value.map(item => consolePresenter.formatValue(key, item)).join(", ")}`
            );
            return;
        }
        value.forEach((item, index) => {
            logger.log(`${indent}${chalk.yellowBright(`  #${index + 1}`)}`);
            consolePresenter.printObject(item, level + 2);
            if (index < value.length - 1) {
                logger.log("");
            }
        });
        return;
    }
    if (value !== null && typeof value === "object") {
        consolePresenter.printObject(value, level + 1);
    } else {
        logger.log(`${indent}  ${consolePresenter.formatValue(key, value)}`);
    }
};

consolePresenter.printObject = function (object, level) {
    const entries = Object.entries(object);
    const scalarEntries = entries.filter(
        ([, value]) => value === null || typeof value !== "object"
    );
    const labelWidth = Math.max(
        0,
        ...scalarEntries.map(([key]) => consolePresenter.formatLabel(key).length)
    );
    const indent = "  ".repeat(level);

    for (const [key, value] of entries) {
        if (Array.isArray(value)) {
            const label = consolePresenter.formatLabel(key);
            if (value.some(item => item !== null && typeof item === "object")) {
                logger.log(`${indent}${chalk.whiteBright(`${label} (${value.length})`)}`);
                value.forEach((item, index) => {
                    logger.log(`${indent}${chalk.yellowBright(`  #${index + 1}`)}`);
                    consolePresenter.printObject(item, level + 2);
                    if (index < value.length - 1) {
                        logger.log("");
                    }
                });
            } else {
                const content = value.length
                    ? value.map(item => consolePresenter.formatValue(key, item)).join(", ")
                    : chalk.dim("None");
                logger.log(`${indent}${chalk.dim(label.padEnd(labelWidth))}  ${content}`);
            }
        } else if (value !== null && typeof value === "object") {
            logger.log(`${indent}${chalk.whiteBright(consolePresenter.formatLabel(key))}`);
            consolePresenter.printObject(value, level + 1);
        } else {
            const label = consolePresenter.formatLabel(key).padEnd(labelWidth);
            logger.log(
                `${indent}${chalk.dim(label)}  ${consolePresenter.formatValue(key, value)}`
            );
        }
    }
};

consolePresenter.formatLabel = function (key) {
    const label = String(key)
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
    return label.replace(/\b(Cpu|Gpu|Os|Ip|Mac|Pid|Uuid|Ram)\b/g, word =>
        word.toUpperCase()
    );
};

consolePresenter.formatValue = function (key, value) {
    if (value === null || value === undefined || value === "") {
        return chalk.dim("Unavailable");
    }
    if (typeof value === "boolean") {
        return value ? chalk.green("Yes") : chalk.yellow("No");
    }
    const normalizedKey = key.toLowerCase();
    if (typeof value === "number") {
        if (normalizedKey.includes("size")) {
            return format.formatBytes(value);
        }
        if (normalizedKey.includes("capacity")) {
            return `${value} mWh`;
        }
        if (normalizedKey.includes("celsius") || normalizedKey.includes("temperature")) {
            return `${value.toFixed(1)} °C`;
        }
        if (normalizedKey.includes("percent")) {
            return `${value.toFixed(1)}%`;
        }
        if (normalizedKey.includes("speed")) {
            return `${value} MHz`;
        }
        if (normalizedKey.includes("minutes")) {
            return `${value} min`;
        }
    }
    return String(value);
};

consolePresenter.displayProcesses = function (data) {
    logger.log(chalk.cyanBright.bold(`TOP PROCESSES — BY ${data.sortedBy.toUpperCase()}`));
    logger.log(chalk.dim("─".repeat(72)));
    if (data.processes.length === 0) {
        logger.log(chalk.dim("No process information is available."));
        return;
    }
    const rows = data.processes.map(process => ({
        pid: String(process.pid),
        name: process.name || "Unknown",
        cpu: `${Number(process.cpuPercent || 0).toFixed(1)}%`,
        memory: `${Number(process.memoryPercent || 0).toFixed(1)}%`,
        state: process.state || "—"
    }));
    const widths = {
        pid: Math.max(3, ...rows.map(row => row.pid.length)),
        name: Math.min(32, Math.max(4, ...rows.map(row => row.name.length))),
        cpu: Math.max(5, ...rows.map(row => row.cpu.length)),
        memory: Math.max(6, ...rows.map(row => row.memory.length))
    };
    logger.log(
        chalk.dim(
            `${"PID".padEnd(widths.pid)}  ${"NAME".padEnd(widths.name)}  ` +
                `${"CPU".padStart(widths.cpu)}  ${"MEMORY".padStart(widths.memory)}  STATE`
        )
    );
    rows.forEach(row => {
        const name =
            row.name.length > widths.name
                ? `${row.name.slice(0, widths.name - 1)}…`
                : row.name;
        logger.log(
            `${row.pid.padEnd(widths.pid)}  ${name.padEnd(widths.name)}  ` +
                `${row.cpu.padStart(widths.cpu)}  ${row.memory.padStart(widths.memory)}  ${row.state}`
        );
    });
};

consolePresenter.progressBar = function (value, label) {
    const percentage = format.clampPercentage(value);
    const width = 30;
    const filled = Math.floor((percentage * width) / 100);
    const text = `[${"█".repeat(filled)}${" ".repeat(width - filled)}] ${percentage.toFixed(1)}% ${label}`;
    return percentage <= 30
        ? chalk.greenBright(text)
        : percentage <= 70
          ? chalk.yellowBright(text)
          : chalk.red(text);
};

consolePresenter.displayDiagnostics = function (
    snapshot,
    result,
    { sampling, thresholds, only } = {}
) {
    const { memory, cpu, disks } = snapshot;
    logger.log(chalk.bold(only ? `Diagnosis • ${only}` : "System diagnosis"));
    if (memory) {
        logger.log(consolePresenter.progressBar(memory.percentUsed, "RAM"));
        logger.log(
            `Available: ${format.formatBytes(memory.available)} of ${format.formatBytes(memory.total)}  Swap used: ${format.formatBytes(memory.swapUsed)}`
        );
    }
    if (Number.isFinite(cpu?.percentUsed)) {
        logger.log(
            consolePresenter.progressBar(
                cpu.percentUsed,
                sampling ? "CPU (last sample)" : "CPU Usage"
            )
        );
    }
    if (sampling) {
        const { minimum, average, maximum, highCount, values, threshold } = sampling;
        logger.log(
            `CPU min ${minimum.toFixed(1)}%  avg ${average.toFixed(1)}%  max ${maximum.toFixed(1)}%`
        );
        logger.log(`${highCount}/${values.length} samples at or above ${threshold}%`);
        logger.verbose(`Samples (%): ${values.map(value => value.toFixed(1)).join(" ")}`);
    }
    if (cpu?.temperature === null) {
        logger.log("CPU temperature not available on this system.");
    } else if (cpu?.temperature !== undefined) {
        logger.log(`CPU Temp: ${cpu.temperature}°C`);
    }
    if (disks?.length === 0) {
        logger.log("Disk usage unavailable.");
    }
    for (const disk of disks ?? []) {
        logger.log(
            consolePresenter.progressBar(disk.percentUsed, `Disk ${disk.fileSystem}`)
        );
    }
    if (thresholds) {
        for (const [name, value] of Object.entries(thresholds)) {
            if (!only || only === name) {
                logger.verbose(
                    `${name} threshold: ${value}${name === "temperature" ? "°C" : "%"}`
                );
            }
        }
    }
    if (result.score === null) {
        return;
    }
    logger.log(
        chalk.bold(
            `\n${only ? "Resource" : "System"} Health Score: ${result.score} / 10 • ${result.status}`
        )
    );
    if (result.healthy) {
        logger.log(chalk.greenBright("✔ No issues detected in measured resources"));
    }
    for (const item of result.findings ?? []) {
        logger.log(chalk.red(`\n[${item.severity.toUpperCase()}] ${item.message}`));
        for (const process of item.evidence.consumers ?? []) {
            const percent =
                item.metric === "cpu" ? process.cpuPercent : process.memoryPercent;
            logger.log(`  ${process.name} (PID ${process.pid})  ${percent.toFixed(1)}%`);
        }
        logger.log(`  → ${item.recommendation}`);
    }
    if (result.processesUnavailable) {
        logger.log("Process details unavailable.");
    }
};

export default consolePresenter;
