import options from "../utils/options.mjs";
import systemInfo from "../services/system-info.mjs";
import presenter from "../presenters/consolePresenter.mjs";
import dashboard from "../presenters/dashboard.mjs";

const infoCommands = {};
const local = {};

local.parseLimit = function (value) {
    const result = Number(value);
    if (!/^[0-9]+$/.test(value) || result < 1 || result > 100) {
        throw new Error("--limit must be an integer between 1 and 100");
    }
    return result;
};

infoCommands.info = async function () {
    if (options.live) {
        if (options.json) {
            throw new Error("--json cannot be combined with --live");
        }
        await dashboard.show();
        return;
    }
    presenter.displayResult(await systemInfo.getOverview());
};

infoCommands.processes = async function () {
    if (!["cpu", "memory"].includes(options.sort)) {
        throw new Error("--sort must be either cpu or memory");
    }
    presenter.displayResult(await systemInfo.getTopProcesses(options));
};

infoCommands.cpu = async function () {
    return presenter.displayResult(await systemInfo.getCpu(options));
};

infoCommands.gpu = async function () {
    return presenter.displayResult(await systemInfo.getGraphics());
};

infoCommands.disk = async function () {
    return presenter.displayResult(await systemInfo.getDisks());
};

infoCommands.memory = async function () {
    return presenter.displayResult(await systemInfo.getMemory());
};

infoCommands.os = async function () {
    return presenter.displayResult(await systemInfo.getOs());
};

infoCommands.network = async function () {
    return presenter.displayResult(await systemInfo.getNetwork());
};

infoCommands.battery = async function () {
    return presenter.displayResult(await systemInfo.getBattery());
};

infoCommands.sensors = async function () {
    return presenter.displayResult(await systemInfo.getSensors());
};

infoCommands.register = function (program) {
    program
        .command("info")
        .description("View a system hardware overview")
        .option("-l, --live", "show a live resource dashboard")
        .action(infoCommands.info);

    program
        .command("cpu")
        .description("View CPU information")
        .option("-t, --temperature", "include CPU temperature")
        .action(infoCommands.cpu);

    program.command("gpu").description("View GPU information").action(infoCommands.gpu);
    program.command("disk").description("View disk information").action(infoCommands.disk);
    program
        .command("memory")
        .description("View installed memory")
        .action(infoCommands.memory);
    program
        .command("os")
        .description("View operating system information")
        .action(infoCommands.os);
    program
        .command("network")
        .description("View network interfaces")
        .action(infoCommands.network);

    program
        .command("battery")
        .description("View battery status and health")
        .action(infoCommands.battery);

    program
        .command("sensors")
        .description("View available temperature sensors")
        .action(infoCommands.sensors);

    program
        .command("processes")
        .description("Show processes using the most CPU or memory")
        .option("-n, --limit <count>", "number of processes to show", local.parseLimit, 10)
        .option("-s, --sort <metric>", "sort by cpu or memory", "cpu")
        .action(infoCommands.processes);
};

export default infoCommands;
