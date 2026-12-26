import daemon from "./daemon.mjs";

try {
    process.send(await daemon.start(Number(process.argv[2])));
} catch (error) {
    process.send({ error: error.message });
    process.exitCode = 1;
}
