import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { access, constants, readdir } from "node:fs/promises";
import path from "node:path";

const platformApps = {};
const local = {};
const execute = promisify(execFile);

local.run = async function (file, args) {
    const { stdout } = await execute(file, args, {
        windowsHide: true,
        timeout: 30000,
        maxBuffer: 16777216,
        env: { ...process.env, LC_ALL: "C", HOMEBREW_NO_AUTO_UPDATE: "1" }
    });
    return stdout;
};

local.find = async function (name) {
    const dirs = (process.env.PATH ?? "").split(path.delimiter);
    if (process.platform === "darwin") {
        dirs.push("/opt/homebrew/bin", "/usr/local/bin");
    }
    for (const dir of dirs.filter(dir => path.isAbsolute(dir))) {
        const file = path.join(dir, name);
        if (
            await access(file, constants.X_OK).then(
                () => true,
                () => false
            )
        ) {
            return file;
        }
    }
};

local.windows = async function (run, winget) {
    const script = String.raw`
        [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
        $keys = @('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
                  'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
                  'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*')
        $items = Get-ItemProperty -Path $keys -ErrorAction SilentlyContinue |
            Where-Object { $_.DisplayName -and $_.EstimatedSize -gt 0 -and $_.SystemComponent -ne 1 -and !$_.ParentKeyName } |
            Select-Object DisplayName, EstimatedSize, NoRemove
        ConvertTo-Json -InputObject @($items) -Compress`;
    const output = await run("powershell.exe", [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        script
    ]);
    const rows = JSON.parse(output.replace(/^\uFEFF/, ""));
    const names = new Set();
    const duplicates = new Set();
    for (const row of rows) {
        if (names.has(row.DisplayName)) {
            duplicates.add(row.DisplayName);
        }
        names.add(row.DisplayName);
    }
    return rows.map(row => ({
        name: row.DisplayName,
        size: Number(row.EstimatedSize) * 1024,
        eligible: Boolean(
            winget && !Number(row.NoRemove) && !duplicates.has(row.DisplayName)
        )
    }));
};

local.mac = async function (run, brew, list) {
    const paths = new Map();
    for (const file of await list("/Applications")) {
        if (file.endsWith(".app")) {
            paths.set("/Applications/" + file, { name: file.slice(0, -4) });
        }
    }
    if (brew) {
        await local.addBrew(paths, run, brew).catch(() => {});
    }
    if (!paths.size) {
        return [];
    }
    const output = await run("/usr/bin/du", ["-sk", ...paths.keys()]).catch(error => {
        if (error.stdout) {
            return error.stdout;
        }
        throw error;
    });
    return output.split("\n").flatMap(line => {
        const [size, file] = line.split("\t");
        return paths.has(file) ? [{ ...paths.get(file), size: Number(size) * 1024 }] : [];
    });
};

local.addBrew = async function (paths, run, brew) {
    const prefix = (await run(brew, ["--prefix"])).trim();
    const installed = JSON.parse(await run(brew, ["info", "--json=v2", "--installed"]));
    for (const { name } of installed.formulae) {
        paths.set(path.posix.join(prefix, "Cellar", name), {
            name,
            type: "formula",
            token: name
        });
    }
    for (const { token, artifacts } of installed.casks) {
        for (const artifact of artifacts) {
            const target = artifact.app?.[1]?.target ?? artifact.app?.[0];
            if (typeof target !== "string") {
                continue;
            }
            const item = paths.get("/Applications/" + path.posix.basename(target));
            if (item) {
                Object.assign(item, { type: "cask", token });
            }
        }
    }
};

local.desktopFiles = async function () {
    const files = await readdir("/usr/share/applications").catch(() => []);
    return files
        .filter(file => file.endsWith(".desktop"))
        .map(file => "/usr/share/applications/" + file);
};

local.rpm = async function (run, rpm, dnf) {
    const output = await run(rpm, ["-qa", "--qf", "%{NAME}\\t%{SIZE}\\n"]);
    const desktop = new Set();
    if (dnf) {
        const paths = await local.desktopFiles();
        if (paths.length) {
            const owners = await run(rpm, ["-qf", "--qf", "%{NAME}\\n", ...paths]).catch(
                error => error.stdout ?? ""
            );
            for (const name of owners.split("\n")) {
                desktop.add(name);
            }
        }
    }
    return output
        .trim()
        .split("\n")
        .map(line => {
            const [name, size] = line.split("\t");
            return { name, size: Number(size), eligible: desktop.has(name) };
        });
};

local.arch = async function (run, pacman) {
    const output = await run(pacman, ["-Qi"]);
    const files = await run(pacman, ["-Qo", ...(await local.desktopFiles())]).catch(
        error => error.stdout ?? ""
    );
    const desktop = new Set(
        files.split("\n").map(line => line.match(/ is owned by (\S+)/)?.[1])
    );
    return output.split(/\n\n/).flatMap(block => {
        const name = block.match(/^Name\s*:\s*(\S+)/m)?.[1];
        const match = block.match(/^Installed Size\s*:\s*([\d.]+)\s*(B|KiB|MiB|GiB)/m);
        if (!name || !match) {
            return [];
        }
        const size =
            Number(match[1]) * 1024 ** ["B", "KiB", "MiB", "GiB"].indexOf(match[2]);
        return [{ name, size, eligible: desktop.has(name) }];
    });
};

platformApps.sources = async function (
    linux,
    platform = process.platform,
    find = local.find,
    run = local.run,
    list = readdir
) {
    if (platform === "win32") {
        const winget = await find("winget.exe");
        return { Windows: () => local.windows(run, winget) };
    }
    if (platform === "darwin") {
        const brew = await find("brew");
        return { macOS: () => local.mac(run, brew, list) };
    }
    if (platform !== "linux") {
        return {};
    }
    const [dpkg, apt, snap, flatpak, rpm, dnf, pacman] = await Promise.all(
        ["dpkg-query", "apt", "snap", "flatpak", "rpm", "dnf", "pacman"].map(find)
    );
    const sources = {};
    if (dpkg) {
        sources.Debian = () => linux.debian(Boolean(apt));
    }
    if (snap) {
        sources.Snap = linux.snap;
    }
    if (flatpak) {
        sources.Flatpak = linux.flatpak;
    }
    if (rpm) {
        sources.RPM = () => local.rpm(run, rpm, dnf);
    }
    if (pacman) {
        sources.Pacman = () => local.arch(run, pacman);
    }
    return sources;
};

export default platformApps;
