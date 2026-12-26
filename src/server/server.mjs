import apps from "../services/apps.mjs";
import http from "node:http";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import monitor from "./monitor.mjs";

const server = {};
const local = {};

local.assets = new Map([
    ["/", ["index.html", "text/html"]],
    ["/app.js", ["app.js", "text/javascript"]],
    ["/style.css", ["style.css", "text/css"]]
]);

local.allowsRequest = function (req, allowed) {
    const host = req.headers.host;
    const origin = req.headers.origin;
    const matchesOrigin = !origin || origin === "http://" + host;
    const crossSite = req.headers["sec-fetch-site"] === "cross-site";
    return allowed.has(host) && matchesOrigin && !crossSite;
};

server.start = async function (port, source = monitor.create()) {
    let inventory;
    let expires = 0;
    let lastScan = 0;
    const clients = new Set();
    const history = [];
    const files = new Map();
    for (const [path, [file, type]] of local.assets) {
        files.set(path, {
            type,
            body: readFileSync(new URL("../web/" + file, import.meta.url))
        });
    }
    const listener = http.createServer((req, res) => {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader(
            "Content-Security-Policy",
            "default-src 'self'; frame-ancestors 'none'; object-src 'none'"
        );
        res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
        if (!local.allowsRequest(req, allowed)) {
            return res.writeHead(403).end();
        }
        if (req.method !== "GET") {
            return res.writeHead(405, { Allow: "GET" }).end();
        }
        const path = req.url.split("?")[0];
        const file = files.get(path);
        if (file) {
            return res
                .writeHead(200, { "Content-Type": file.type + "; charset=utf-8" })
                .end(file.body);
        }
        if (path === "/api/apps") {
            const refresh = req.url === "/api/apps?refresh=1";
            if (
                !inventory ||
                Date.now() >= expires ||
                (refresh && Date.now() - lastScan >= 3000)
            ) {
                lastScan = Date.now();
                inventory = apps.collect();
                expires = Date.now() + 60000;
            }
            return inventory
                .then(result => {
                    res.writeHead(200, { "Content-Type": "application/json" });
                    res.end(JSON.stringify(result));
                })
                .catch(() => res.writeHead(500).end());
        }
        if (path === "/api/live") {
            res.writeHead(200, {
                "Content-Type": "text/event-stream",
                "X-Accel-Buffering": "no"
            });
            clients.add(res);
            res.on("close", () => clients.delete(res));
            res.write(
                "data: " + JSON.stringify({ ...source.snapshot(), history }) + "\n\n"
            );
            return;
        }
        const data = source.snapshot();
        const key = path.slice(5);
        if (path !== "/api" && (!path.startsWith("/api/") || !Object.hasOwn(data, key))) {
            return res.writeHead(404).end();
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(path === "/api" ? data : (data[key] ?? null)));
    });
    const allowed = new Set();
    listener.listen(port, "127.0.0.1");
    await once(listener, "listening");
    const address = "127.0.0.1:" + listener.address().port;
    allowed.add(address);
    allowed.add("localhost:" + listener.address().port);
    source.refresh();
    const timer = setInterval(() => {
        source.refresh();
        const data = source.snapshot();
        history.push({
            timestamp: data.timestamp,
            cpu: data.cpu.percentUsed,
            memory: data.memory?.percentUsed
        });
        if (history.length > 300) {
            history.shift();
        }
        if (!clients.size) {
            return;
        }
        const event = "data: " + JSON.stringify(data) + "\n\n";
        for (const client of clients) {
            if (!client.writableNeedDrain) {
                client.write(event);
            }
        }
    }, 1000);
    const web = { url: "http://" + address };
    web.close = async function () {
        clearInterval(timer);
        for (const client of clients) {
            client.end();
        }
        const closed = once(listener, "close");
        listener.close();
        listener.closeAllConnections();
        await closed;
    };
    return web;
};

export default server;
