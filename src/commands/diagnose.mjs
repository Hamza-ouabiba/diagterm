import options from "../utils/options.mjs";
import logger from "../utils/logger.mjs";
import { Option } from "commander";
import systemInfo from "../services/system-info.mjs";
import diagnostics from "../services/diagnostics.mjs";
import sampler from "../services/sampler.mjs";
import presenter from "../presenters/consolePresenter.mjs";

const diagnoseCommand = {};

diagnoseCommand.register = function (program) {
    program
        .command("diagnose")
        .description("Diagnose system resource usage")
        .option("--deep", "sample CPU once per second before evaluating system health")
        .option(
            "--duration <seconds>",
            "CPU sampling duration with --deep (2-300, default 10)",
            value => {
                if (!/^\d+$/.test(value) || Number(value) < 2 || Number(value) > 300) {
                    throw new Error(
                        "--duration must be an integer between 2 and 300 seconds"
                    );
                }
                return Number(value);
            }
        )
        .addOption(
            new Option("--only <resource>", "check one resource").choices([
                "cpu",
                "memory",
                "disk",
                "temperature"
            ])
        )
        .action(async () => {
            const { only, deep, duration, verbose, json } = options;
            if (duration && !deep) {
                throw new Error("--duration requires --deep");
            }
            if (deep && only && only !== "cpu") {
                throw new Error("--deep samples CPU and requires --only cpu or no filter");
            }
            if (deep && !json) {
                logger.log(`Sampling CPU for ${duration ?? 10} seconds…`);
            }
            const sampling = deep
                ? await sampler.sampleCpu(duration ?? 10, diagnostics.thresholds.cpu)
                : undefined;
            const snapshot = await systemInfo.collectDiagnosticSnapshot({
                only,
                cpuUsage: sampling?.values.at(-1)
            });
            const metrics = diagnostics.processMetrics(snapshot, sampling);
            const processes = metrics.length
                ? await systemInfo.getDiagnosticProcesses(metrics).catch(() => null)
                : {};
            const result = diagnostics.evaluate(snapshot, sampling, processes ?? {});
            if (!processes) {
                result.processesUnavailable = true;
            }
            if (json) {
                presenter.displayJson({
                    snapshot,
                    diagnostics: result,
                    sampling,
                    thresholds: verbose ? diagnostics.thresholds : undefined
                });
            } else {
                presenter.displayDiagnostics(snapshot, result, {
                    sampling,
                    thresholds: diagnostics.thresholds,
                    only
                });
            }
        });
};

export default diagnoseCommand;
