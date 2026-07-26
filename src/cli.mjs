import { Command } from "commander";
import diagnoseCommand from "./commands/diagnose.mjs";
import infoCommands from "./commands/info.mjs";

const cli = {};

cli.createProgram = function () {
    const program = new Command();

    program
        .name("diagterm")
        .alias("diag")
        .description("Inspect system hardware and diagnose performance issues")
        .version("1.1.0")
        .option("--json", "output machine-readable JSON");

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
