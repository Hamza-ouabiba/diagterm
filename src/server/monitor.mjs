import si from "systeminformation";
import os from "node:os";
import systemInfo from "../services/system-info.mjs";
import diagnostics from "../services/diagnostics.mjs";

const monitor = {};
const local = {};

local.collectCpu = async function () {
    const load = await si.currentLoad();
    return {
        percentUsed: load.currentLoad,
        cores: load.cpus.map(core => core.load)
    };
};

local.collectMemory = async function () {
    const snapshot = await systemInfo.collectDiagnosticSnapshot({
        only: "memory"
    });
    return snapshot.memory;
};

local.collectNetwork = async function () {
    const interfaces = await si.networkStats();
    return interfaces.map(network => ({
        iface: network.iface,
        download: network.rx_sec >= 0 ? network.rx_sec : null,
        upload: network.tx_sec >= 0 ? network.tx_sec : null
    }));
};

local.collectProcesses = function () {
    return systemInfo.getDiagnosticProcesses(["cpu", "memory"], 10);
};

local.collectSensors = async function () {
    const result = await systemInfo.getSensors();
    return result.sensors;
};

local.collectDisks = async function () {
    const disks = await si.fsSize();
    return disks.map(disk => ({
        fileSystem: disk.fs,
        mount: disk.mount,
        size: disk.size,
        available: disk.available,
        used: disk.used,
        percentUsed: disk.size ? (disk.used / disk.size) * 100 : null
    }));
};

local.collectBattery = async function () {
    const result = await systemInfo.getBattery();
    return result.battery;
};

local.collectGpu = async function () {
    const graphics = await si.graphics();
    return graphics.controllers.map(controller => ({
        model: controller.model,
        vendor: controller.vendor,
        vram: controller.vram,
        utilizationGpu: controller.utilizationGpu
    }));
};

local.collectOverview = async function () {
    return {
        hostname: os.hostname(),
        platform: os.type(),
        release: os.release(),
        arch: os.arch(),
        ...(await systemInfo.getOverview())
    };
};

local.collectors = {
    cpu: [1000, local.collectCpu],
    memory: [1000, local.collectMemory],
    network: [1000, local.collectNetwork],
    processes: [5000, local.collectProcesses],
    sensors: [5000, local.collectSensors],
    disks: [5000, local.collectDisks],
    battery: [30000, local.collectBattery],
    gpu: [30000, local.collectGpu],
    overview: [Infinity, local.collectOverview]
};

local.refreshMetric = async function (state, name, collect) {
    try {
        state.data[name] = await Promise.resolve().then(collect);
    } catch {
        state.data[name] = null;
        state.next[name] = Date.now() + 5000;
    } finally {
        state.pending.delete(name);
    }
};

monitor.create = function (collectors = local.collectors) {
    const state = {
        data: {},
        pending: new Set(),
        next: {}
    };
    for (const name of Object.keys(collectors)) {
        state.data[name] = undefined;
    }

    const instance = {};
    instance.refresh = function (now = Date.now()) {
        const tasks = [];
        for (const [name, settings] of Object.entries(collectors)) {
            const [interval, collect] = settings;
            if (state.pending.has(name) || now < state.next[name]) {
                continue;
            }
            state.pending.add(name);
            state.next[name] = now + interval;
            tasks.push(local.refreshMetric(state, name, collect));
        }
        return Promise.all(tasks);
    };

    instance.snapshot = function () {
        const data = state.data;
        const cpu = {
            ...data.cpu,
            temperature: data.sensors?.cpu?.mainCelsius ?? null
        };
        const snapshot = {
            cpu,
            memory: data.memory,
            disks: data.disks ?? []
        };
        return {
            ...data,
            cpu,
            timestamp: Date.now(),
            uptime: os.uptime(),
            unavailable: Object.keys(data).filter(key => data[key] === null),
            diagnose: diagnostics.evaluate(snapshot, undefined, data.processes ?? {})
        };
    };
    return instance;
};

export default monitor;
