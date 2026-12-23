import systemInfo from "../services/system-info.mjs";
import presenter from "../presenters/consolePresenter.mjs";
import dashboard from "../presenters/dashboard.mjs";

const infoCommands = {};

infoCommands.register = function (program) {
    program
        .command("info")
        .description("View a system hardware overview")
        .option("-l, --live", "show a live resource dashboard")
        .action(async (options, command) => {
            if (options.live) {
                if (command.optsWithGlobals().json) {
                    throw new Error("--json cannot be combined with --live");
                }
                await dashboard.show();
                return;
            }
            presenter.displayResult(await systemInfo.getOverview(), command.optsWithGlobals());
        });

    program
        .command("cpu")
        .description("View CPU information")
        .option("-t, --temperature", "include CPU temperature")
        .action(async (options, command) =>
            presenter.displayResult(await systemInfo.getCpu(options), command.optsWithGlobals()));

    program.command("gpu").description("View GPU information")
        .action(async (_options, command) =>
            presenter.displayResult(await systemInfo.getGraphics(), command.optsWithGlobals()));
    program.command("disk").description("View disk information")
        .action(async (_options, command) =>
            presenter.displayResult(await systemInfo.getDisks(), command.optsWithGlobals()));
    program.command("memory").description("View installed memory")
        .action(async (_options, command) =>
            presenter.displayResult(await systemInfo.getMemory(), command.optsWithGlobals()));
    program.command("os").description("View operating system information")
        .action(async (_options, command) =>
            presenter.displayResult(await systemInfo.getOs(), command.optsWithGlobals()));
    program.command("network").description("View network interfaces")
        .action(async (_options, command) =>
            presenter.displayResult(await systemInfo.getNetwork(), command.optsWithGlobals()));

    program.command("battery").description("View battery status and health")
        .action(async (_options, command) =>
            presenter.displayResult(await systemInfo.getBattery(), command.optsWithGlobals()));

    program.command("sensors").description("View available temperature sensors")
        .action(async (_options, command) =>
            presenter.displayResult(await systemInfo.getSensors(), command.optsWithGlobals()));

    program
        .command("processes")
        .description("Show processes using the most CPU or memory")
        .option("-n, --limit <count>", "number of processes to show", (value) => {
            const result = Number.parseInt(value, 10);
            if (!Number.isInteger(result) || result < 1 || result > 100) {
                throw new Error("--limit must be an integer between 1 and 100");
            }
            return result;
        }, 10)
        .option("-s, --sort <metric>", "sort by cpu or memory", "cpu")
        .action(async (options, command) => {
            if (!["cpu", "memory"].includes(options.sort)) {
                throw new Error("--sort must be either cpu or memory");
            }
            presenter.displayResult(await systemInfo.getTopProcesses(options), command.optsWithGlobals());
        });
};

export default infoCommands;

