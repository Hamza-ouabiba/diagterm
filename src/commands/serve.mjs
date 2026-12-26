import options from "../utils/options.mjs";
import logger from "../utils/logger.mjs";

const serveCommand = {};
const local = {};

local.display = function (status) {
    if (options.json) {
        return logger.log(JSON.stringify(status));
    }
    if (status.running) {
        return logger.log(`DiagTerm dashboard  ${status.url}  (PID ${status.pid})`);
    }
    logger.log(status.stopped ? "Dashboard stopped." : "Dashboard is not running.");
};

local.parsePort = function (value) {
    if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
        throw new Error("--port must be an integer from 1 to 65535");
    }
    return Number(value);
};

local.request = async function (command) {
    const { default: daemon } = await import("../server/daemon.mjs");
    local.display(await daemon.request(command));
};

serveCommand.run = async function () {
    const { default: daemon } = await import("../server/daemon.mjs");
    const status = options.background
        ? await daemon.background(options.port)
        : await daemon.start(options.port);
    local.display(status);
};

serveCommand.status = async function () {
    await local.request("status");
};

serveCommand.stop = async function () {
    await local.request("stop");
};

serveCommand.register = function (program) {
    program
        .command("serve")
        .description("Start the local web dashboard")
        .option("-b, --background", "keep running after the terminal closes")
        .option("-p, --port <number>", "local HTTP port", local.parsePort, 3000)
        .action(serveCommand.run);
    program
        .command("status")
        .description("Show dashboard status and URL")
        .action(serveCommand.status);
    program.command("stop").description("Stop the dashboard").action(serveCommand.stop);
};

export default serveCommand;
