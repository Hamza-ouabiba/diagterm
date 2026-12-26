import http from "node:http";

const dependencies = {};
const local = {};

local.link = function (index, provider, user) {
    if (!provider || !user || provider === user) {
        return;
    }
    if (!index.has(provider)) {
        index.set(provider, new Set());
    }
    index.get(provider).add(user);
};

local.snapRequest = function (path) {
    return new Promise((resolve, reject) => {
        const request = http.get({ socketPath: "/run/snapd.socket", path }, response => {
            let body = "";
            response.setEncoding("utf8");
            response.on("data", chunk => {
                body += chunk;
            });
            response.on("error", reject);
            response.on("end", () => {
                try {
                    if (response.statusCode !== 200) {
                        throw new Error("Snap metadata unavailable");
                    }
                    resolve(JSON.parse(body).result);
                } catch (error) {
                    reject(error);
                }
            });
        });
        request.on("error", reject);
        request.setTimeout(4000, () =>
            request.destroy(new Error("Snap metadata timed out"))
        );
    });
};

local.names = function (field) {
    return field
        .split(/[,|]/)
        .map(entry => entry.trim().split(/[\s:]/)[0])
        .filter(Boolean);
};

dependencies.snap = async function (items, request = local.snapRequest) {
    const [snaps, connections] = await Promise.all([
        request("/v2/snaps"),
        request("/v2/connections?select=all")
    ]);
    const users = new Map();
    const installed = new Map(snaps.map(snap => [snap.name, snap]));
    for (const snap of snaps) {
        local.link(users, snap.base, snap.name);
    }
    for (const { plug, slot } of connections.established) {
        local.link(users, slot.snap, plug.snap);
    }
    for (const plug of connections.plugs) {
        const provider = plug.attrs?.["default-provider"];
        if (provider) {
            local.link(users, provider.split(":")[0], plug.snap);
        }
    }
    const providers = new Set(
        connections.slots
            .filter(slot => slot.interface === "content")
            .map(slot => slot.snap)
    );
    for (const item of items) {
        const snap = installed.get(item.name);
        if (!snap) {
            continue;
        }
        item.usedBy = [...(users.get(item.name) ?? [])].sort();
        item.protected = snap.type !== "app" || snap.status !== "active";
        item.application = Boolean(item.eligible || snap.apps?.length);
        item.unused = providers.has(item.name) && !item.application && !item.usedBy.length;
    }
};

dependencies.debian = function (items, removable) {
    const users = new Map();
    for (const item of items) {
        for (const name of local.names(item.requires)) {
            local.link(users, name, item.name);
        }
    }
    for (const item of items) {
        const usedBy = new Set();
        for (const name of local.names(item.name + "," + item.provides)) {
            for (const user of users.get(name) ?? []) {
                if (user !== item.name) {
                    usedBy.add(user);
                }
            }
        }
        item.usedBy = [...usedBy].sort();
        item.unused =
            item.section?.split("/").at(-1) === "libs" &&
            removable.has(item.name) &&
            !item.application &&
            !item.usedBy.length;
    }
};

dependencies.describe = function (source, item) {
    const usedBy = item.usedBy ?? [];
    let status = "unknown";
    if (item.protected) {
        status = "protected";
    } else if (usedBy.length) {
        status = "in-use";
    } else if (item.unused) {
        status = "unused";
    } else if (
        item.application ||
        source === "Flatpak" ||
        source === "Windows" ||
        (source === "macOS" && item.type !== "formula") ||
        (["RPM", "Pacman"].includes(source) && item.eligible)
    ) {
        status = "application";
    }
    return {
        status,
        usedBy
    };
};

export default dependencies;
