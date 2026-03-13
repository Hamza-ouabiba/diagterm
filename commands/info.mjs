import si from "systeminformation";
import utl from "./util.mjs";
import { global } from "./global.mjs";

const info = {}; // public scope 

info.retrieveDisks = async function () {
    const disk = await si.diskLayout();
    const infos = {};
    infos.disks = [];
    disk.forEach((disk) => {
        const obj = {
            name: disk.name,
            type: disk.type,
            size: disk.size
        }
        infos.disks.push(obj);
    });

    utl.displayInfo(infos);
    return infos;
};

info.retriveRAMs = async function () {  
    const rams = await si.memLayout();
    const infos = {};
    infos.rams = [];
    rams.forEach((stick) => {
        const obj = {   
            type: stick.type,
            manufacturer: stick.manufacturer,
            clockSpeed: stick.clockSpeed
        } 
        infos.rams.push(obj);
    });

    utl.displayInfo(infos);
    return infos;
};

info.retrieveSpecs = async function () { 
    const cpu = await si.cpu();
    const rams = await si.memLayout();
    const disk = await si.diskLayout();
    const infos = {};
    infos.cpu = {
        model: cpu.manufacturer + "-" + cpu.brand,
        cores: cpu.cores,
        cache: cpu.cache
    };
    infos.rams = [];
    rams.forEach((stick) => {
        const obj = {
            type: stick.type,
            manufacturer: stick.manufacturer,
            clockSpeed: stick.clockSpeed
        } 
        infos.rams.push(obj);
    });
    infos.disks = [];
    disk.forEach((disk) => {
        const obj = {
            name: disk.name,
            type: disk.type,
            size: disk.size
        }
        infos.disks.push(obj);
    });

    utl.displayInfo(infos);
    return infos;
};

info.retrieveBattery = async function () {  
    const battery = await si.battery();
    const infos = {};
    infos.battery = {
        hasBattery: battery.hasBattery,
        cycleCount: battery.cycleCount,
        isCharging: battery.isCharging,
        designedCapacity: battery.designedCapacity,
        maxCapacity: battery.maxCapacity,
        currentCapacity: battery.currentCapacity,
        voltage: battery.voltage,
        percent: battery.percent,
        timeRemaining: battery.timeRemaining
    };

    utl.displayInfo(infos);
    return infos;
};

info.retrieveGraphics = async function () {  
    const graphics = await si.graphics();
    const infos = {};
    infos.graphics = {
        controllers: graphics.controllers,
        displays: graphics.displays
    };

    utl.displayInfo(infos);
    return infos;
};

info.retrieveOSInfo = async function () {
    const osInfo = await si.osInfo();
    const infos = {};
    infos.os = {
        platform: osInfo.platform,
        distro: osInfo.distro,
        release: osInfo.release,
        codename: osInfo.codename,
        kernel: osInfo.kernel,
        arch: osInfo.arch,
        hostname: osInfo.hostname,
        build: osInfo.build,
        servicePack: osInfo.servicepack
    };

    utl.displayInfo(infos);
    return infos;
};

info.retrieveNetwork = async function () {
    const network = await si.networkInterfaces();
    const infos = {};
    infos.network = [];
    network.forEach((net) => {
        const obj = {
            iface: net.iface,
            ip4: net.ip4,
            ip6: net.ip6,
            mac: net.mac,
            internal: net.internal, 
            virtual: net.virtual,
            operstate: net.operstate
        } 
        infos.network.push(obj);
    });

    utl.displayInfo(infos);
    return infos;
};

info.retrieveCpu = async function () {  

    const retrieveCpuTemp = async function () {   
        const temp = await si.cpuTemperature();
        const infos = {};
        infos.temperature = {
            main: temp.main,
            cores: temp.cores,
            max: temp.max
        };
        return infos;
    };

    const cpu = await si.cpu();
    const infos = {};
    infos.cpu = {
        model: cpu.manufacturer + "-" + cpu.brand,
        cores: cpu.cores,
        cache: cpu.cache
    };
    if (global.options?.temperature) {
        const tempInfo = await retrieveCpuTemp();
        const hasTemp = tempInfo.temperature.main !== null;
        if (hasTemp) {
            infos.cpu.temperature = tempInfo.temperature;
        } else {
            const platform = (await si.osInfo()).platform;
            console.log(platform)
            switch (platform.toLocaleLowerCase()) {
                case "windows":
                    infos.cpu.temperature = "unavailable (run as administrator)";
                    break;
                case "darwin":
                    infos.cpu.temperature = "unavailable (your chip may not be supported)";
                    break;
                case "linux":
                    infos.cpu.temperature = "unavailable (try: sudo apt install lm-sensors && sudo sensors-detect)";
                    break;
                default:
                    infos.cpu.temperature = "unavailable";
            }
        }
    }
    utl.displayInfo(infos);
    return infos;
};

export default info;