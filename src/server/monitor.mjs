import si from "systeminformation";
import os from "node:os";
import systemInfo from "../services/system-info.mjs";
import diagnostics from "../services/diagnostics.mjs";

const monitor = {};
const local = {};

local.collectors = {
    cpu: [1000, async () => {
        const load = await si.currentLoad();
        return { percentUsed: load.currentLoad, cores: load.cpus.map(core => core.load) };
    }],
    memory: [1000, async () => (await systemInfo.collectDiagnosticSnapshot({ only: "memory" })).memory],
    network: [1000, async () => (await si.networkStats()).map(({ iface, rx_sec, tx_sec }) =>
        ({ iface, download: rx_sec >= 0 ? rx_sec : null, upload: tx_sec >= 0 ? tx_sec : null }))],
    processes: [5000, () => systemInfo.getDiagnosticProcesses(["cpu", "memory"], 10)],
    sensors: [5000, async () => (await systemInfo.getSensors()).sensors],
    disks: [5000, async () => (await si.fsSize()).map(({ fs, mount, size, available, used }) =>
        ({ fileSystem: fs, mount, size, available, used, percentUsed: size ? used / size * 100 : null }))],
    battery: [30000, async () => (await systemInfo.getBattery()).battery],
    gpu: [30000, async () => (await si.graphics()).controllers.map(({ model, vendor, vram, utilizationGpu }) =>
        ({ model, vendor, vram, utilizationGpu }))],
    overview: [Infinity, async () => ({
        hostname: os.hostname(), platform: os.type(), release: os.release(), arch: os.arch(),
        ...(await systemInfo.getOverview())
    })]
};

monitor.create = function (collectors = local.collectors) {
    const data = Object.fromEntries(Object.keys(collectors).map(key => [key, undefined]));
    const pending = new Set();
    const next = {};
    const instance = {};

    instance.refresh = function (now = Date.now()) {
        const tasks = [];
        for (const [name, [interval, collect]] of Object.entries(collectors)) {
            if (pending.has(name) || now < next[name]) {
                continue;
            }
            pending.add(name);
            next[name] = now + interval;
            tasks.push(Promise.resolve().then(collect).then(value => {
                data[name] = value;
            }).catch(() => {
                data[name] = null;
                next[name] = Date.now() + 5000;
            }).finally(() => pending.delete(name)));
        }
        return Promise.all(tasks);
    };

    instance.snapshot = function () {
        const cpu = { ...data.cpu, temperature: data.sensors?.cpu?.mainCelsius ?? null };
        const snapshot = { cpu, memory: data.memory, disks: data.disks ?? [] };
        return {
            ...data, cpu, timestamp: Date.now(), uptime: os.uptime(),
            unavailable: Object.keys(data).filter(key => data[key] === null),
            diagnose: diagnostics.evaluate(snapshot, undefined, data.processes ?? {})
        };
    };
    return instance;
};

export default monitor;
