import si from "systeminformation";
import utl from "./util.mjs";

const diagnose = {}; // public scope

diagnose.getDiagnostics = async function () {
    try {
        utl.outputInfo("Running diagnostics...\n");

        const getDiskUsage = async () => {
            const disks = await si.fsSize();
            return disks.map(disk => ({
                ...disk,
                percentUsed: (disk.used / disk.size) * 100
            }));
        };

        const getRamUsage = async () => {
            const mem = await si.mem();
            return { ...mem, percentUsed: (mem.used / mem.total) * 100 };
        };

        const getCpuUsage = async () => {
            const load = await si.currentLoad();
            return { percentUsed: load.currentLoad };
        };

        const getCpuTemp = async () => {
            const temp = await si.cpuTemperature();
            // If temperature cannot be read, return null
            return temp.main && temp.main > 0 ? temp.main : null;
        };

        const ram = await getRamUsage();
        const disks = await getDiskUsage();
        const cpu = await getCpuUsage();
        const cpuTemp = await getCpuTemp();

        // --- draw progress bars ---
        utl.drawProgressBar(ram.percentUsed.toFixed(1), "RAM");
        utl.drawProgressBar(cpu.percentUsed.toFixed(1), "CPU Usage");
        if (cpuTemp !== null) {
            utl.drawProgressBar(cpuTemp.toFixed(1), "CPU Temp");
        } else {
            utl.outputInfo("CPU temperature not available on this system.\n");
        }

        disks.forEach(disk => {
            utl.drawProgressBar(disk.percentUsed.toFixed(1), `on disk letter '${disk.fs}'`);
        });

        const health = {
            rams: { health: true, issue: {} },
            disks: { health: true, issue: {} },
            cpu: { health: true, issue: {} }
        };

        const suggestions = [];
        let score = 10;

        // --- check RAM ---
        if (ram.percentUsed >= 80) {
            health.rams.health = false;
            health.rams.issue = ram;
            utl.outputRed("⚠ Memory usage is high. Try closing some applications or browser tabs.");
            suggestions.push("Close unused applications or browser tabs");
            score -= 1.5;
        }

        // --- check Disks ---
        disks.forEach(disk => {
            if (disk.percentUsed >= 80) {
                health.disks.health = false;
                health.disks.issue = disk;
                utl.outputRed(`⚠ Disk ${disk.fs} is almost full. Free up space ASAP!`);
                suggestions.push(`Free space on ${disk.fs}`);
                score -= 1.5;
            }
        });

        // --- check CPU Usage ---
        if (cpu.percentUsed >= 85) {
            health.cpu.health = false;
            health.cpu.issue = cpu;
            utl.outputRed("⚠ CPU usage is very high. Check background processes.");
            suggestions.push("Check background processes consuming CPU");
            score -= 2;
        }

        // --- check CPU temperature if available ---
        if (cpuTemp !== null && cpuTemp >= 85) {
            health.cpu.health = false;
            suggestions.push("CPU temperature is high! Check cooling or reduce load");
            score -= 2;
            utl.outputRed(`⚠ CPU temperature is high (${cpuTemp}°C)`);
        }

        // --- display Summary ---
        utl.outputInfo("\nSummary:");
        if (health.rams.health) utl.outputInfo("✔ Memory usage is good");
        if (health.disks.health) utl.outputInfo("✔ Disk usage is good");
        if (health.cpu.health) utl.outputInfo("✔ CPU status is good");

        // --- display Suggestions ---
        if (suggestions.length > 0) {
            utl.outputInfo("\nSuggestions:");
            suggestions.forEach(s => {
                console.log(`• ${s}`);
            });
        }

        // --- display Health Score ---
        let status = "";
        if (score >= 9) status = "Excellent";
        else if (score >= 7.5) status = "Good";
        else if (score >= 6) status = "Moderate";
        else if (score >= 4) status = "Poor";
        else status = "Critical";

        utl.outputInfo(`\nSystem Health Score: ${score} / 10`);
        utl.outputInfo(`Status: ${status}\n`);

    } catch (err) {
        utl.outputRed(`Error running diagnostics: ${err.message}`);
    }
};

export default diagnose;