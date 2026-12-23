import { createRequire } from "node:module";
import options from "./utils/options.mjs";
import logger from "./utils/logger.mjs";
import { Command } from "commander";
import diagnoseCommand from "./commands/diagnose.mjs";
import infoCommands from "./commands/info.mjs";

const { version } = createRequire(import.meta.url)("../package.json");
const cli = {};

cli.createProgram = function () {
    const program = new Command();

    program
        .name("diagterm")
        .alias("diag")
        .description("Inspect system hardware and diagnose performance issues")
        .version(version, "--version")
        .option("--json", "output results as JSON")
        .option("-v, --verbose", "show additional command and diagnostic details")
        .configureHelp({ showGlobalOptions: true })
        .hook("preAction", (_program, command) => {
            for (const key of Object.keys(options)) delete options[key];
            Object.assign(options, command.optsWithGlobals());
            logger.verbose(`Running diagterm ${command.name()}`);
        });

    infoCommands.register(program);
    diagnoseCommand.register(program);
    return program;
};

cli.run = async function (argv = process.argv) {
    try {
        await cli.createProgram().parseAsync(argv);
    } catch (error) {
        logger.error(`Error: ${error?.message ?? error}`);
        process.exitCode = 1;
    }
};

export default cli;
