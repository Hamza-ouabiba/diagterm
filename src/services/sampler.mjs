import { setTimeout as delay } from "node:timers/promises";
import systemInfo from "./system-info.mjs";

const sampler = {};

sampler.sampleCpu = async function (seconds, threshold, wait = delay) {
    // Establish a baseline so the first interval excludes earlier CPU activity.
    await systemInfo.getCpuUsage();
    const start = performance.now();
    const values = [];
    for (let i = 1; i <= seconds; i++) {
        await wait(Math.max(0, start + i * 1000 - performance.now()));
        values.push(await systemInfo.getCpuUsage());
    }
    const highCount = values.filter(value => value >= threshold).length;
    return {
        values, highCount, threshold,
        sustained: highCount >= seconds * 0.8,
        minimum: Math.min(...values),
        maximum: Math.max(...values),
        average: values.reduce((sum, value) => sum + value, 0) / seconds
    };
};

export default sampler;
