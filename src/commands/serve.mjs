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

serveCommand.register = function (program) {
    program
        .command("serve")
        .description("Start the local web dashboard")
        .option("-b, --background", "keep running after the terminal closes")
        .option(
            "-p, --port <number>",
            "local HTTP port",
            value => {
                if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
                    throw new Error("--port must be an integer from 1 to 65535");
                }
                return Number(value);
            },
            3000
        )
        .action(async () => {
            const { default: daemon } = await import("../server/daemon.mjs");
            const status = options.background
                ? await daemon.background(options.port)
                : await daemon.start(options.port);
            local.display(status);
        });
    for (const name of ["status", "stop"]) {
        program
            .command(name)
            .description(
                name === "stop" ? "Stop the dashboard" : "Show dashboard status and URL"
            )
            .action(async () => {
                const { default: daemon } = await import("../server/daemon.mjs");
                local.display(await daemon.request(name));
            });
    }
};

export default serveCommand;
