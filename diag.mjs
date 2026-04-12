#!/usr/bin/env node
import { Command } from "commander";
import info from "./commands/info.mjs";
import diagnose from "./commands/diagnose.mjs";
import { global } from "./commands/global.mjs";
const diag = new Command();

diag.name("diagterm")
       .alias("diag")
       .hook("preAction", (_, actionCommand) => { global.options = actionCommand.opts(); })

diag.command("info")
       .description("view system specs all in once")
       .option("-l, --live", "view system specs live")
       .action(async () => await info.retrieveSpecs());

diag.command("cpu")
       .summary("view cpu information")
       .option("-t, --temperature", "show cpu temperature")
       .action(async () => await info.retrieveCpu());

diag.command("gpu")
       .summary("view gpu information")
       .action(() => info.retrieveGraphics());

diag.command("disk")
       .summary("view disk information")
       .action(() => info.retrieveDisks());

diag.command("memory")
       .summary("view memory information")
       .action(async () => await info.retriveRAMs());

diag.command("os")
       .summary("view os information")
       .action(async () => await info.retrieveOSInfo());

diag.command("network")
       .summary("view network information")
       .action(async () => await info.retrieveNetwork());

diag.command("diagnose")
       .summary("diagnose system performance")
       .action(() => diagnose.getDiagnostics());
diag.parseAsync();