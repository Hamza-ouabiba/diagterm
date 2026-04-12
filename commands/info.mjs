import si from "systeminformation";
import utl from "./util.mjs";
import { global } from "./global.mjs";

const info = {};
const infoHelpers = {};
let cache = {};

infoHelpers.mapDisk = function (disk) {
    return {
        name: disk.name,
        type: disk.type,
        size: disk.size
    };
};

infoHelpers.mapRam = function (stick) {
    return {
        type: stick.type,
        manufacturer: stick.manufacturer,
        clockSpeed: stick.clockSpeed
    };
};
infoHelpers.retrieveCpuTemp = async function () {
    const temp = await si.cpuTemperature();
    return {
        main: temp.main, 
        cores: temp.cores,
        max: temp.max
    };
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

info.retrieveSpecs = async function () {
    try {
        const [cpu, ram, disk] = await Promise.all([
            si.cpu(),
            si.memLayout(),
            si.diskLayout()
        ]);

        const infos = {
            cpu: {
                model: cpu.manufacturer + "-" + cpu.brand,
                cores: cpu.cores,
                cache: cpu.cache
            },
            rams: ram.map(infoHelpers.mapRam),
            disks: disk.map(infoHelpers.mapDisk)
        };

        utl.displayInfo(infos);
        return infos;
    } catch (err) {
        utl.outputError("Failed to retrieve specs: " + err.message);
    }
};

info.retrieveBattery = async function () {
    try {
        const battery = await si.battery();

        const infos = {
            battery: {
                hasBattery: battery.hasBattery,
                cycleCount: battery.cycleCount,
                isCharging: battery.isCharging,
                designedCapacity: battery.designedCapacity,
                maxCapacity: battery.maxCapacity,
                currentCapacity: battery.currentCapacity,
                voltage: battery.voltage,
                percent: battery.percent,
                timeRemaining: battery.timeRemaining
            }
        };

        utl.displayInfo(infos);
        return infos;
    } catch (err) {
        utl.outputError("Failed to retrieve battery info: " + err.message);
    }
};

info.retrieveGraphics = async function () {
    try {
        const graphics = await si.graphics();

        const infos = {
            graphics: {
                controllers: graphics.controllers,
                displays: graphics.displays
            }
        };

        utl.displayInfo(infos);
        return infos;
    } catch (err) {
        utl.outputError("Failed to retrieve graphics info: " + err.message);
    }
};

info.retrieveOSInfo = async function () {
    try {
        const osInfo = await si.osInfo();

        const infos = {
            os: {
                platform: osInfo.platform,
                distro: osInfo.distro,
                release: osInfo.release,
                codename: osInfo.codename,
                kernel: osInfo.kernel,
                arch: osInfo.arch,
                hostname: osInfo.hostname,
                build: osInfo.build,
                servicePack: osInfo.servicepack
            }
        };

        utl.displayInfo(infos);
        return infos;
    } catch (err) {
        utl.outputError("Failed to retrieve OS info: " + err.message);
    }
};

info.retrieveNetwork = async function () {
    try {
        const network = await si.networkInterfaces();

        const infos = {
            network: network.map((net) => ({
                iface: net.iface,
                ip4: net.ip4,
                ip6: net.ip6,
                mac: net.mac,
                internal: net.internal,
                virtual: net.virtual,
                operstate: net.operstate
            }))
        };

        utl.displayInfo(infos);
        return infos;
    } catch (err) {
        utl.outputError("Failed to retrieve network info: " + err.message);
    }
};

info.retrieveCpu = async function () {
    try {
        if (cache.cpu) return cache.cpu;

        const cpu = await si.cpu();

        const infos = {
            cpu: {
                model: cpu.manufacturer + "-" + cpu.brand,
                cores: cpu.cores,
                cache: cpu.cache
            }
        };

        if (global.options?.temperature) {
            const tempInfo = await infoHelpers.retrieveCpuTemp();

            if (tempInfo.main !== null) {
                infos.cpu.temperature = tempInfo;
            } else {
                const platform = (await si.osInfo()).platform.toLowerCase();

                switch (platform) {
                    case "windows":
                        infos.cpu.temperature = "unavailable (run as administrator)";
                        break;
                    case "darwin":
                        infos.cpu.temperature = "unavailable (unsupported chip)";
                        break;
                    case "linux":
                        infos.cpu.temperature = "unavailable (install lm-sensors)";
                        break;
                    default:
                        infos.cpu.temperature = "unavailable";
                }
            }
        }

        cache.cpu = infos;
        utl.displayInfo(infos);
        return infos;
    } catch (err) {
        utl.outputError("Failed to retrieve CPU info: " + err.message);
    }
};

export default info;