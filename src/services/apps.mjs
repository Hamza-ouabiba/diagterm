import dependencies from "./dependencies.mjs";
import platformApps from "./platform-apps.mjs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readdir, stat } from "node:fs/promises";

const apps = {};
const local = {};
const run = promisify(execFile);
const settings = {
    timeout: 10000,
    maxBuffer: 8388608,
    env: {
        ...process.env,
        LC_ALL: "C"
    }
};

local.debian = async function (apt) {
    const format =
        "${binary:Package}\\t${Installed-Size}\\t${db:Status-Status}\\t${Essential}\\t${Protected}\\t${Priority}\\t${Depends},${Pre-Depends}\\t${Provides}\\t${Section}\\n";
    const { stdout } = await run("dpkg-query", ["-W", "-f=" + format], settings);
    const owners = await run(
        "dpkg-query",
        ["-S", "/usr/share/applications/*.desktop"],
        settings
    ).catch(() => ({ stdout: "" }));
    const desktop = new Set(owners.stdout.split("\n").map(line => line.split(": ")[0]));
    const items = stdout.split("\n").flatMap(line => {
        const [
            name,
            size,
            state,
            essential,
            protectedFlag,
            priority,
            requires,
            provides,
            section
        ] = line.split("\t");
        if (state !== "installed") {
            return [];
        }
        const application = desktop.has(name);
        const protectedPackage =
            essential === "yes" ||
            protectedFlag === "yes" ||
            ["required", "important"].includes(priority) ||
            /^linux-(image|modules|headers)-/.test(name);
        return [
            {
                name,
                size: Number(size) * 1024,
                requires,
                provides,
                application,
                section,
                protected: protectedPackage,
                eligible: apt && application && ["optional", "extra"].includes(priority)
            }
        ];
    });
    const simulation = apt
        ? await run("apt-get", ["-s", "autoremove"], settings).catch(() => null)
        : null;
    const removable = new Set(
        Array.from(simulation?.stdout.matchAll(/^Remv (\S+)/gm) ?? [], match => match[1])
    );
    dependencies.debian(items, removable);
    return items;
};

local.snap = async function () {
    const directory = "/var/lib/snapd/snaps";
    const totals = new Map();
    for (const file of await readdir(directory)) {
        const match = /^(.+)_([^_]+)\.snap$/.exec(file);
        if (!match) {
            continue;
        }
        const { size, nlink } = await stat(directory + "/" + file);
        const total = totals.get(match[1]) ?? { size: 0, sharedBytes: 0 };
        total.size += size;
        if (nlink > 1) {
            total.sharedBytes += size;
        }
        totals.set(match[1], total);
    }
    const items = await Promise.all(
        Array.from(totals, async ([name, total]) => {
            const files = await readdir(`/snap/${name}/current/meta/gui`).catch(() => []);
            return {
                name,
                ...total,
                eligible: files.some(file => file.endsWith(".desktop"))
            };
        })
    );
    await dependencies.snap(items).catch(() => {
        for (const item of items) {
            item.eligible = false;
        }
    });
    return items;
};

local.flatpak = async function () {
    const { stdout } = await run(
        "flatpak",
        ["list", "--app", "--columns=name,size,ref,installation"],
        settings
    );
    return stdout.split("\n").flatMap(line => {
        const [name, label, ref, installation] = line.split("\t");
        const match = label?.trim().match(/^([\d.]+)\s*([kKMGT]?)B$/);
        if (!match) {
            return [];
        }
        const size =
            Number(match[1]) *
            1000 ** ["", "K", "M", "G", "T"].indexOf(match[2].toUpperCase());
        return [{ name, size, ref, installation }];
    });
};

local.uninstall = function (source, item) {
    if (
        source === "Windows" &&
        item.eligible &&
        /^[A-Za-z0-9][A-Za-z0-9 ._()+-]*$/.test(item.name)
    ) {
        return `winget uninstall --exact --name "${item.name}"`;
    }
    if (
        source === "macOS" &&
        ["formula", "cask"].includes(item.type) &&
        /^[a-z0-9][a-z0-9+@._-]*$/.test(item.token)
    ) {
        return `brew uninstall --${item.type} ${item.token}`;
    }
    if (item.eligible && /^[a-zA-Z0-9][a-zA-Z0-9_.+@-]*$/.test(item.name)) {
        if (source === "RPM") {
            return "sudo dnf remove " + item.name;
        }
        if (source === "Pacman") {
            return "sudo pacman -R " + item.name;
        }
    }
    if (
        source === "Debian" &&
        item.eligible &&
        /^[a-z0-9][a-z0-9+.\-]*[a-z0-9](?::[a-z0-9-]+)?$/.test(item.name)
    ) {
        return "sudo apt remove " + item.name;
    }
    if (
        source === "Snap" &&
        item.eligible &&
        /^[a-z0-9][a-z0-9-]*(?:_[a-z0-9]+)?$/.test(item.name)
    ) {
        return "sudo snap remove " + item.name;
    }
    if (
        source === "Flatpak" &&
        ["user", "system"].includes(item.installation) &&
        /^app\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_]+\/[A-Za-z0-9_.-]+$/.test(item.ref)
    ) {
        return `flatpak uninstall --${item.installation} ${item.ref}`;
    }
    return null;
};

apps.collect = async function (sources) {
    sources ??= await platformApps.sources(local);
    const entries = [];
    const unavailable = [];
    await Promise.all(
        Object.entries(sources).map(async ([source, collect]) => {
            try {
                for (const item of await collect()) {
                    const { name, size } = item;
                    const { status, usedBy } = dependencies.describe(source, item);
                    const blocked = ["protected", "in-use", "unused"].includes(status);
                    if (Number.isFinite(size) && size > 0) {
                        entries.push({
                            name,
                            size,
                            source,
                            status,
                            usedBy,
                            sharedBytes: item.sharedBytes,
                            uninstall: blocked ? null : local.uninstall(source, item)
                        });
                    }
                }
            } catch {
                unavailable.push(source);
            }
        })
    );
    return {
        platform: process.platform,
        sources: Object.keys(sources),
        entries: entries.sort((a, b) => b.size - a.size),
        unavailable
    };
};

export default apps;
