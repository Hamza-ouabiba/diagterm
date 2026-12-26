import serveCommand from "./commands/serve.mjs";
import fs from "fs-extra";
import options from "./utils/options.mjs";
import logger from "./utils/logger.mjs";
import { Command } from "commander";
import diagnoseCommand from "./commands/diagnose.mjs";
import infoCommands from "./commands/info.mjs";

const cli = {};
const local = {};

// this will let us read version regardless of the current dir so the use of absolute path is required
const { version } = fs.readJsonSync(new URL("../package.json", import.meta.url));

local.prepareCommand = function (_program, command) {
    for (const key of Object.keys(options)) {
        delete options[key];
    }
    Object.assign(options, command.optsWithGlobals());
    logger.verbose(`Running diagterm ${command.name()}`);
};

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
        .hook("preAction", local.prepareCommand);

    infoCommands.register(program);
    diagnoseCommand.register(program);
    serveCommand.register(program);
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
