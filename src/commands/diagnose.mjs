import systemInfo from "../services/system-info.mjs";
import diagnostics from "../services/diagnostics.mjs";
import presenter from "../presenters/consolePresenter.mjs";

const diagnoseCommand = {};

diagnoseCommand.register = function (program) {
    program
        .command("diagnose")
        .description("Diagnose system resource usage")
        .action(async (_options, command) => {
            const snapshot = await systemInfo.collectDiagnosticSnapshot();
            const result = diagnostics.evaluate(snapshot);
            if (command.optsWithGlobals().json) {
                presenter.displayJson({ snapshot, diagnostics: result });
            } else {
                presenter.displayDiagnostics(snapshot, result);
            }
        });
};

export default diagnoseCommand;
