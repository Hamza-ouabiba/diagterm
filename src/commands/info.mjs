import options from "../utils/options.mjs";
import systemInfo from "../services/system-info.mjs";
import presenter from "../presenters/consolePresenter.mjs";
import dashboard from "../presenters/dashboard.mjs";

const infoCommands = {};

infoCommands.register = function (program) {
    program
        .command("info")
        .description("View a system hardware overview")
        .option("-l, --live", "show a live resource dashboard")
        .action(async () => {
            if (options.live) {
                if (options.json) {
                    throw new Error("--json cannot be combined with --live");
                }
                await dashboard.show();
                return;
            }
            presenter.displayResult(await systemInfo.getOverview());
        });

    program
        .command("cpu")
        .description("View CPU information")
        .option("-t, --temperature", "include CPU temperature")
        .action(async () => presenter.displayResult(await systemInfo.getCpu(options)));

    program
        .command("gpu")
        .description("View GPU information")
        .action(async () => presenter.displayResult(await systemInfo.getGraphics()));
    program
        .command("disk")
        .description("View disk information")
        .action(async () => presenter.displayResult(await systemInfo.getDisks()));
    program
        .command("memory")
        .description("View installed memory")
        .action(async () => presenter.displayResult(await systemInfo.getMemory()));
    program
        .command("os")
        .description("View operating system information")
        .action(async () => presenter.displayResult(await systemInfo.getOs()));
    program
        .command("network")
        .description("View network interfaces")
        .action(async () => presenter.displayResult(await systemInfo.getNetwork()));

    program
        .command("battery")
        .description("View battery status and health")
        .action(async () => presenter.displayResult(await systemInfo.getBattery()));

    program
        .command("sensors")
        .description("View available temperature sensors")
        .action(async () => presenter.displayResult(await systemInfo.getSensors()));

    program
        .command("processes")
        .description("Show processes using the most CPU or memory")
        .option(
            "-n, --limit <count>",
            "number of processes to show",
            value => {
                const result = Number(value);
                if (!/^[0-9]+$/.test(value) || result < 1 || result > 100) {
                    throw new Error("--limit must be an integer between 1 and 100");
                }
                return result;
            },
            10
        )
        .option("-s, --sort <metric>", "sort by cpu or memory", "cpu")
        .action(async () => {
            if (!["cpu", "memory"].includes(options.sort)) {
                throw new Error("--sort must be either cpu or memory");
            }
            presenter.displayResult(await systemInfo.getTopProcesses(options));
        });
};

export default infoCommands;
