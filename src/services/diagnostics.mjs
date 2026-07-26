const diagnostics = {};

diagnostics.thresholds = Object.freeze({
    memory: 80,
    disk: 80,
    cpu: 85,
    temperature: 85
});

diagnostics.evaluate = function (snapshot) {
    const issues = [];
    const suggestions = [];
    let score = 10;

    if (snapshot.memory.percentUsed >= diagnostics.thresholds.memory) {
        issues.push("Memory usage is high.");
        suggestions.push("Close unused applications or browser tabs.");
        score -= 1.5;
    }

    for (const disk of snapshot.disks) {
        if (disk.percentUsed >= diagnostics.thresholds.disk) {
            issues.push(`Disk ${disk.fileSystem} is almost full.`);
            suggestions.push(`Free space on ${disk.fileSystem}.`);
            score -= 1.5;
        }
    }

    if (snapshot.cpu.percentUsed >= diagnostics.thresholds.cpu) {
        issues.push("CPU usage is very high.");
        suggestions.push("Check background processes consuming CPU.");
        score -= 2;
    }

    if (snapshot.cpu.temperature !== null &&
        snapshot.cpu.temperature >= diagnostics.thresholds.temperature) {
        issues.push(`CPU temperature is high (${snapshot.cpu.temperature}°C).`);
        suggestions.push("Check cooling and reduce sustained CPU load.");
        score -= 2;
    }

    score = Math.max(0, score);
    const status = score >= 9 ? "Excellent"
        : score >= 7.5 ? "Good"
            : score >= 6 ? "Moderate"
                : score >= 4 ? "Poor" : "Critical";

    return { healthy: issues.length === 0, issues, suggestions, score, status };
};

export default diagnostics;
