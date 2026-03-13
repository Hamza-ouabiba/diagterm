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
       .action(() => info.retrieveSpecs());

diag.command("cpu")
       .summary("view cpu information")
       .option("-t, --temperature", "show cpu temperature")
       .action(() => info.retrieveCpu());

diag.command("gpu")
       .summary("view gpu information")
       .action(() => info.retrieveGraphics());

diag.command("disk")
       .summary("view disk information")
       .action(() => info.retrieveDisks());

diag.command("memory")
       .summary("view memory information")
       .action(() => info.retriveRAMs());

diag.command("os")
       .summary("view os information")
       .action(() => info.retrieveOSInfo());  

diag.command("network")
       .summary("view network information")
       .action(() => info.retrieveNetwork());

diag.command("diagnose")
       .summary("diagnose system performance")
       .action(() => diagnose.getDiagnostics());
diag.parseAsync();