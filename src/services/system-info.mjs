import si from "systeminformation";

const systemInfo = {};
const local = {};

local.mapDisk = function (disk) {
    return {
        name: disk.name,
        type: disk.type,
        size: disk.size,
        vendor: disk.vendor,
        interfaceType: disk.interfaceType
    };
}

local.mapMemory = function (stick) {
    return {
        type: stick.type,
        manufacturer: stick.manufacturer,
        clockSpeed: stick.clockSpeed,
        size: stick.size
    };
}

local.cpuModel = function (cpu) {
    return [cpu.manufacturer, cpu.brand].filter(Boolean).join(" - ") || null;
}

systemInfo.getCpu = async function ({ temperature = false } = {}) {
    const [cpu, temp] = await Promise.all([
        si.cpu(),
        temperature ? si.cpuTemperature() : Promise.resolve(null)
    ]);
    const result = {
        cpu: {
            model: local.cpuModel(cpu),
            cores: cpu.cores,
            cache: cpu.cache
        }
    };
    if (temperature) {
        result.cpu.temperature = temp?.main > 0
            ? { main: temp.main, cores: temp.cores, max: temp.max }
            : "unavailable";
    }
    return result;
}

systemInfo.getGraphics = async function () {
    const graphics = await si.graphics();
    return { graphics: { controllers: graphics.controllers, displays: graphics.displays } };
}

systemInfo.getDisks = async function () {
    return { disks: (await si.diskLayout()).map(local.mapDisk) };
}

systemInfo.getMemory = async function () {
    return { memory: (await si.memLayout()).map(local.mapMemory) };
}

systemInfo.getOs = async function () {
    return { os: await si.osInfo() };
}

systemInfo.getNetwork = async function () {
    return { network: await si.networkInterfaces() };
}

systemInfo.getBattery = async function () {
    const battery = await si.battery();
    if (!battery.hasBattery) {
        return { battery: { available: false } };
    }
    return {
        battery: {
            available: true,
            percent: battery.percent,
            charging: battery.isCharging,
            acConnected: battery.acConnected,
            timeRemainingMinutes: battery.timeRemaining,
            designedCapacity: battery.designedCapacity,
            currentCapacity: battery.currentCapacity,
            voltage: battery.voltage,
            manufacturer: battery.manufacturer,
            model: battery.model
        }
    };
}

systemInfo.getSensors = async function () {
    const [temperature, graphics] = await Promise.all([
        si.cpuTemperature(),
        si.graphics()
    ]);
    const cpu = {
        mainCelsius: temperature.main > 0 ? temperature.main : null,
        maximumCelsius: temperature.max > 0 ? temperature.max : null,
        coreCelsius: (temperature.cores ?? []).filter((value) => value > 0),
        socketCelsius: (temperature.socket ?? []).filter((value) => value > 0)
    };
    const graphicsSensors = graphics.controllers
        .filter((controller) => controller.temperatureGpu > 0 ||
            controller.temperatureMemory > 0)
        .map((controller) => ({
            model: controller.model,
            gpuCelsius: controller.temperatureGpu > 0
                ? controller.temperatureGpu : null,
            memoryCelsius: controller.temperatureMemory > 0
                ? controller.temperatureMemory : null
        }));
    const cpuAvailable = cpu.mainCelsius !== null ||
        cpu.maximumCelsius !== null ||
        cpu.coreCelsius.length > 0 ||
        cpu.socketCelsius.length > 0;
    const available = cpuAvailable || graphicsSensors.length > 0;

    if (!available) {
        return {
            sensors: {
                available: false,
                message: process.platform === "win32"
                    ? "Temperature data is not exposed by Windows or this hardware. Try an Administrator terminal; some systems still do not provide it."
                    : "Temperature data is not exposed by this operating system or hardware."
            }
        };
    }
    return {
        sensors: {
            available: true,
            cpu: cpuAvailable ? cpu : null,
            graphics: graphicsSensors
        }
    };
}

systemInfo.getTopProcesses = async function ({ limit = 10, sort = "cpu" } = {}) {
    const result = await si.processes();
    const property = sort === "memory" ? "mem" : "cpu";
    const processes = result.list
        .filter((process) => Number.isFinite(process[property]))
        .sort((left, right) => right[property] - left[property])
        .slice(0, limit)
        .map((process) => ({
            pid: process.pid,
            name: process.name,
            cpuPercent: process.cpu,
            memoryPercent: process.mem,
            state: process.state
        }));
    return { sortedBy: sort, processes };
}

systemInfo.getOverview = async function () {
    const [cpu, memory, disks] = await Promise.all([si.cpu(), si.memLayout(), si.diskLayout()]);
    return {
        cpu: { model: local.cpuModel(cpu), cores: cpu.cores },
        memory: memory.map(local.mapMemory),
        disks: disks.map(local.mapDisk)
    };
}

systemInfo.collectDiagnosticSnapshot = async function () {
    const [memory, fileSystems, load, temperature] = await Promise.all([
        si.mem(),
        si.fsSize(),
        si.currentLoad(),
        si.cpuTemperature()
    ]);
    return {
        memory: { percentUsed: (memory.used / memory.total) * 100 },
        disks: fileSystems.map((disk) => ({
            fileSystem: disk.fs,
            percentUsed: disk.size > 0 ? (disk.used / disk.size) * 100 : 0
        })),
        cpu: {
            percentUsed: load.currentLoad,
            temperature: temperature.main > 0 ? temperature.main : null
        }
    };
}

systemInfo.getLiveSnapshot = async function () {
    const [load, memory, networks] = await Promise.all([
        si.currentLoad(), si.mem(), si.networkStats()
    ]);
    return {
        cpuPercent: load.currentLoad,
        cores: load.cpus.map((core) => core.load),
        memoryUsed: memory.used,
        memoryTotal: memory.total,
        network: networks[0] ?? {}
    };
}

export default systemInfo;
