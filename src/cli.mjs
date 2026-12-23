import { createRequire } from "node:module";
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
        .version(version, "-v, --version")
        .option("--json", "output results as JSON");

    infoCommands.register(program);
    diagnoseCommand.register(program);
    return program;
};

cli.run = async function (argv = process.argv) {
    try {
        await cli.createProgram().parseAsync(argv);
    } catch (error) {
        console.error(`Error: ${error?.message ?? error}`);
        process.exitCode = 1;
    }
};

export default cli;
