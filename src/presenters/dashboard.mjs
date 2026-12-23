import blessed from "blessed";
import systemInfo from "../services/system-info.mjs";
import format from "../utils/format.mjs";

const dashboard = {};
const local = {};

local.renderBar = function (value, width = 20) {
    const percentage = format.clampPercentage(value);
    const filled = Math.round((percentage / 100) * width);
    const color = percentage <= 30 ? "green" : percentage <= 70 ? "yellow" : "red";
    return `{${color}-fg}${"█".repeat(filled)}${" ".repeat(width - filled)}{/${color}-fg}`;
}

local.box = function (attributes) {
    return blessed.box({ border: "line", tags: true, ...attributes });
};

dashboard.show = async function () {
    const screen = blessed.screen({ smartCSR: true, title: "DiagTerm" });
    const cpuBox = local.box({ top: 0, left: 0, width: "50%", height: "50%", label: "CPU" });
    const memoryBox = local.box({ top: 0, left: "50%", width: "50%", height: "50%", label: "Memory" });
    const networkBox = local.box({ top: "50%", left: 0, width: "100%", height: "50%", label: "Network" });
    [cpuBox, memoryBox, networkBox].forEach((item) => screen.append(item));

    let stopped = false;
    screen.key(["q", "C-c"], () => {
        stopped = true;
        screen.destroy();
    });

    while (!stopped) {
        try {
            const data = await systemInfo.getLiveSnapshot();
            const memoryPercent = (data.memoryUsed / data.memoryTotal) * 100;
            cpuBox.setContent(`Usage: ${data.cpuPercent.toFixed(1)}%\n[${local.renderBar(data.cpuPercent)}]\n\nCores:\n${data.cores.map((value) => value.toFixed(1)).join(" | ")}`);
            memoryBox.setContent(`Usage: ${memoryPercent.toFixed(1)}%\n[${local.renderBar(memoryPercent)}]\n\nUsed: ${format.formatBytes(data.memoryUsed)}\nTotal: ${format.formatBytes(data.memoryTotal)}`);
            networkBox.setContent(`Download: ${format.formatBytes(data.network.rx_sec ?? 0)}/s\nUpload: ${format.formatBytes(data.network.tx_sec ?? 0)}/s`);
            screen.render();
        } catch (error) {
            networkBox.setContent(`Update failed: ${error.message}`);
            screen.render();
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }
}

export default dashboard;
