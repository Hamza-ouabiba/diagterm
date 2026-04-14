import si from "systeminformation";
import utl from "./util.mjs";
import { global } from "./global.mjs";
import scr from "./screen.mjs";

const info = {};
const infoHelpers = {};
let cache = {};

infoHelpers.mapDisk = (disk) => ({
    name: disk.name,
    type: disk.type,
    size: disk.size,
    vendor: disk.vendor,
    interfaceType: disk.interfaceType
});

infoHelpers.mapRam = (stick) => ({
    type: stick.type,
    manufacturer: stick.manufacturer,
    clockSpeed: stick.clockSpeed,
    size: stick.size
});

infoHelpers.retrieveCpuTemp = async () => {
    const temp = await si.cpuTemperature();
    return {
        main: temp.main,
        cores: temp.cores,
        max: temp.max
    };
};

info.showLive = function () {
    const screen = scr.createScreen("HTOP");

    const cpuBox = scr.createBox({
        top: 0,
        left: 0,
        width: "50%",
        height: "50%",
        label: "CPU",
        border: "line",
        tags: true
    });

    const ramBox = scr.createBox({
        top: 0,
        left: "50%",
        width: "50%",
        height: "50%",
        label: "RAM",
        border: "line",
        tags: true
    });

    const netBox = scr.createBox({
        top: "50%",
        left: 0,
        width: "100%",
        height: "50%",
        label: "Network",
        border: "line",
        tags: true
    });

    screen.append(cpuBox);
    screen.append(ramBox);
    screen.append(netBox);

    let interval;

    screen.key(["q", "C-c"], () => {
        clearInterval(interval);
        process.exit(0);
    });

    async function update() {
        try {
            const [cpuLoad, mem, netStats] = await Promise.all([
                si.currentLoad(),
                si.mem(),
                si.networkStats()
            ]);

            const cpuPercent = cpuLoad.currentLoad;
            const cores = cpuLoad.cpus.map(c => c.load.toFixed(1)).join(" | ");

            cpuBox.setContent(
                `{green-fg}Usage:{/green-fg} ${cpuPercent.toFixed(1)}%\n` +
                `[${scr.renderBar(cpuPercent)}]\n\n` +
                `{cyan-fg}Cores:{/cyan-fg}\n${cores}`
            );

            const ramPercent = (mem.used / mem.total) * 100;

            ramBox.setContent(
                `{green-fg}Usage:{/green-fg} ${ramPercent.toFixed(1)}%\n` +
                `[${scr.renderBar(ramPercent)}]\n\n` +
                `Used: ${(mem.used / 1e9).toFixed(2)} GB\n` +
                `Total: ${(mem.total / 1e9).toFixed(2)} GB`
            );

            const net = netStats[0] || {};
            netBox.setContent(
                `{green-fg}Download:{/green-fg} ${(net.rx_sec / 1024).toFixed(1)} KB/s\n` +
                `{green-fg}Upload:{/green-fg} ${(net.tx_sec / 1024).toFixed(1)} KB/s`
            );

            screen.render();
        } catch (err) {
            cpuBox.setContent("Error fetching CPU data");
            ramBox.setContent("Error fetching RAM data");
            netBox.setContent("Error fetching Network data");
            screen.render();
        }
    }

    interval = setInterval(update, 1000);
};

info.retrieveDisks = async function () {
    try {
        if (cache.disks) return cache.disks;

        const disks = await si.diskLayout();
        const infos = { disks: disks.map(infoHelpers.mapDisk) };

        cache.disks = infos;
        utl.displayInfo(infos);
        return infos;
    } catch (err) {
        utl.outputError("Failed to retrieve disks: " + err.message);
    }
};

info.retrieveRAMs = async function () {
    try {
        if (cache.rams) return cache.rams;

        const rams = await si.memLayout();
        const infos = { rams: rams.map(infoHelpers.mapRam) };

        cache.rams = infos;
        utl.displayInfo(infos);
        return infos;
    } catch (err) {
        utl.outputError("Failed to retrieve RAM info: " + err.message);
    }
};

info.retrieveCpu = async function () {
    try {
        if (cache.cpu) return cache.cpu;

        const cpu = await si.cpu();

        const infos = {
            cpu: {
                model: `${cpu.manufacturer} - ${cpu.brand}`,
                cores: cpu.cores,
                cache: cpu.cache
            }
        };

        if (global.options?.temperature) {
            const temp = await infoHelpers.retrieveCpuTemp();

            infos.cpu.temperature =
                temp.main !== null ? temp : "unavailable";
        }

        cache.cpu = infos;
        utl.displayInfo(infos);
        return infos;
    } catch (err) {
        utl.outputError("Failed to retrieve CPU info: " + err.message);
    }
};

info.retrieveSpecs = async function () {
    try {
        const [cpu, ram, disk] = await Promise.all([
            si.cpu(),
            si.memLayout(),
            si.diskLayout()
        ]);

        const infos = {
            cpu: {
                model: `${cpu.manufacturer} - ${cpu.brand}`,
                cores: cpu.cores
            },
            rams: ram.map(infoHelpers.mapRam),
            disks: disk.map(infoHelpers.mapDisk)
        };

        if (global.options.live) {
            this.showLive();
        } else { 
            utl.displayInfo(infos); 
        }
        return infos;
    } catch (err) {
        utl.outputError("Failed to retrieve specs: " + err.message);
    }
};

export default info;