const diagnostics = {};
const local = {};

diagnostics.thresholds = Object.freeze({
    memory: 80,
    disk: 80,
    cpu: 85,
    temperature: 85
});

local.addFinding = function (
    report,
    id,
    metric,
    value,
    message,
    recommendation,
    penalty,
    evidence = {}
) {
    const consumers = report.processes[metric];
    const top = consumers?.[0];
    if (top) {
        recommendation = `Check ${top.name} (PID ${top.pid}), the largest current ${metric === "cpu" ? "CPU" : "memory"} consumer.`;
    }
    report.findings.push({
        id,
        metric,
        value,
        threshold: diagnostics.thresholds[metric],
        severity: penalty === 2 ? "high" : "medium",
        message,
        recommendation,
        evidence: { ...evidence, consumers }
    });
    report.score -= penalty;
};

diagnostics.processMetrics = function (snapshot, sampling) {
    const metrics = [];
    if (sampling?.sustained ?? snapshot.cpu?.percentUsed >= diagnostics.thresholds.cpu) {
        metrics.push("cpu");
    }
    if (snapshot.memory?.percentUsed >= diagnostics.thresholds.memory) {
        metrics.push("memory");
    }
    return metrics;
};

diagnostics.evaluate = function (snapshot, sampling, processes = {}) {
    const report = { findings: [], score: 10, processes };
    const { memory, cpu, disks = [] } = snapshot;
    const metrics = diagnostics.processMetrics(snapshot, sampling);
    const highCpu = metrics.includes("cpu");
    if (metrics.includes("memory")) {
        local.addFinding(
            report,
            "HIGH_MEMORY_USAGE",
            "memory",
            memory.percentUsed,
            memory.swapUsed > 0
                ? "Memory usage is high and swap is in use."
                : "Memory usage is high.",
            "Close unused applications or browser tabs.",
            1.5,
            { available: memory.available, swapUsed: memory.swapUsed }
        );
    }
    for (const disk of disks) {
        if (disk.percentUsed >= diagnostics.thresholds.disk) {
            local.addFinding(
                report,
                "LOW_DISK_SPACE",
                "disk",
                disk.percentUsed,
                `Disk ${disk.fileSystem} is almost full.`,
                `Free space on ${disk.fileSystem}.`,
                1.5,
                { fileSystem: disk.fileSystem }
            );
        }
    }
    if (highCpu) {
        local.addFinding(
            report,
            "HIGH_CPU_USAGE",
            "cpu",
            sampling?.average ?? cpu.percentUsed,
            sampling ? "Sustained high CPU usage detected." : "CPU usage is very high.",
            "Check background processes consuming CPU.",
            2,
            sampling ? { highCount: sampling.highCount, count: sampling.values.length } : {}
        );
    }
    if (cpu?.temperature >= diagnostics.thresholds.temperature) {
        local.addFinding(
            report,
            "HIGH_CPU_TEMPERATURE",
            "temperature",
            cpu.temperature,
            `CPU temperature is high (${cpu.temperature}°C).`,
            highCpu
                ? "CPU load may be contributing. Recheck temperature after reducing the workload."
                : "Check cooling and monitor CPU temperature.",
            2
        );
    }

    const { findings } = report;
    const score = Math.max(0, report.score);
    const status =
        score >= 9
            ? "Excellent"
            : score >= 7.5
              ? "Good"
              : score >= 6
                ? "Moderate"
                : score >= 4
                  ? "Poor"
                  : "Critical";
    const measured = [
        memory?.percentUsed,
        cpu?.percentUsed,
        cpu?.temperature,
        ...disks.map(disk => disk.percentUsed)
    ].some(Number.isFinite);
    return {
        healthy: measured ? findings.length === 0 : null,
        issues: findings.map(item => item.message),
        suggestions: findings.map(item => item.recommendation),
        findings,
        score: measured ? score : null,
        status: measured ? status : "Unavailable"
    };
};

export default diagnostics;
