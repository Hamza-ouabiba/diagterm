import net from "node:net";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { once } from "node:events";
import { fork } from "node:child_process";
import server from "./server.mjs";

const daemon = {};
const local = {};
const directory = path.join(os.homedir(), ".diagterm");
const socket =
    process.platform === "win32"
        ? "\\\\.\\pipe\\diagterm-" + os.userInfo().username
        : path.join(directory, "control.sock");

local.listen = async function (control) {
    await fs.mkdir(directory, { recursive: true, mode: 0o700 });
    if (process.platform !== "win32") {
        const stats = await fs.lstat(directory);
        if (!stats.isDirectory() || stats.uid !== process.getuid() || stats.mode & 0o077) {
            throw new Error(
                "Dashboard control requires a private ~/.diagterm directory (mode 700)"
            );
        }
    }
    try {
        control.listen(socket);
        await once(control, "listening");
    } catch (error) {
        if (error.code !== "EADDRINUSE" || process.platform === "win32") {
            throw error;
        }
        const status = await daemon.request();
        if (status.running || !(await fs.lstat(socket)).isSocket()) {
            throw error;
        }
        await fs.unlink(socket);
        control.listen(socket);
        await once(control, "listening");
    }
};

daemon.request = async function (command = "status") {
    const client = net.createConnection(socket);
    client.setTimeout(3000, () => client.destroy(new Error("Dashboard control timed out")));
    try {
        await once(client, "connect");
        client.write(command + "\n");
        let data = "";
        for await (const chunk of client) {
            data += chunk;
        }
        return JSON.parse(data);
    } catch (error) {
        if (["ENOENT", "ECONNREFUSED"].includes(error.code)) {
            return { running: false };
        }
        throw error;
    } finally {
        client.destroy();
    }
};

daemon.start = async function (port) {
    const current = await daemon.request();
    if (current.running) {
        throw new Error("Dashboard already running at " + current.url);
    }
    const web = await server.start(port);
    const status = { running: true, pid: process.pid, url: web.url };
    let stopping = false;
    const instance = {};
    const control = net.createServer(client => {
        client.on("error", () => client.destroy());
        client.setTimeout(3000, () => client.destroy());
        let input = "";
        client.on("data", async chunk => {
            input += chunk;
            if (input.length > 32) {
                return client.destroy();
            }
            if (!input.includes("\n")) {
                return;
            }
            client.pause();
            if (input === "stop\n") {
                await instance.shutdown();
                client.end(JSON.stringify({ running: false, stopped: true }));
            } else {
                client.end(JSON.stringify(status));
            }
        });
    });
    instance.shutdown = async function () {
        if (stopping) {
            return;
        }
        stopping = true;
        control.close();
        await web.close();
        process.off("SIGINT", instance.shutdown);
        process.off("SIGTERM", instance.shutdown);
    };
    try {
        await local.listen(control);
    } catch (error) {
        await web.close();
        throw error;
    }
    process.once("SIGINT", instance.shutdown);
    process.once("SIGTERM", instance.shutdown);
    return status;
};

daemon.background = function (port) {
    return new Promise((resolve, reject) => {
        const child = fork(new URL("./worker.mjs", import.meta.url), [String(port)], {
            detached: true,
            stdio: "ignore",
            execArgv: []
        });
        child.once("error", reject);
        child.once("exit", () => reject(new Error("Dashboard exited during startup")));
        child.once("message", result => {
            child.disconnect();
            child.unref();
            if (result.error) {
                reject(new Error(result.error));
            } else {
                resolve(result);
            }
        });
    });
};

export default daemon;
