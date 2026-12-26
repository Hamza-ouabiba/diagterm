const local = {};
const ui = Object.fromEntries(
    [...document.querySelectorAll("[id]")].map(node => [node.id, node])
);
const readings = [];
const initialSpace = new Map();
let latest;
let paused = false;

local.element = function (tag, ...children) {
    const node = document.createElement(tag);
    node.append(...children);
    return node;
};

local.bytes = function (value) {
    if (!Number.isFinite(value)) {
        return "—";
    }
    const index = Math.min(4, Math.floor(Math.log2(Math.max(1, value)) / 10));
    return (value / 1024 ** index).toFixed(1) + " " + ["B", "KB", "MB", "GB", "TB"][index];
};

local.percent = function (value) {
    return Number.isFinite(value) ? value.toFixed(1) + "%" : "—";
};

local.metric = function (name, value, subtitle) {
    return local.element(
        "article",
        local.element("b", name),
        local.element("strong", value),
        local.element("span", subtitle)
    );
};

local.detail = function (title, text, value) {
    const row = local.element("div", title, local.element("b", text));
    row.className = "row detail";
    const group = local.element("div", row);
    if (Number.isFinite(value)) {
        const bar = local.element("progress");
        bar.max = 100;
        bar.value = value;
        bar.setAttribute("aria-label", title);
        group.append(bar);
    }
    return group;
};

local.chart = function () {
    const canvas = ui.chart;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const scale = window.devicePixelRatio;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.font = "11px system-ui";
    ctx.fillStyle = "#658086";
    const duration = Number(ui.range.value);
    for (let n = 0; n <= 4; n++) {
        const y = 10 + (n * (h - 36)) / 4;
        ctx.fillText(100 - n * 25 + "%", 0, y + 4);
        ctx.fillStyle = "#e9efee";
        ctx.fillRect(40, y, w - 40, 1);
        ctx.fillStyle = "#658086";
        ctx.fillText(
            n === 4 ? "Now" : "−" + ((4 - n) * duration) / 4 + "s",
            40 + ((w - 68) * n) / 4,
            h - 1
        );
    }
    for (const [key, color] of [
        ["memory", "#7562db"],
        ["cpu", "#079775"]
    ]) {
        let previous;
        for (const point of readings) {
            const age = (latest.timestamp - point.timestamp) / 1000;
            if (age > duration || !Number.isFinite(point[key])) {
                continue;
            }
            const x = 40 + (w - 44) * (1 - age / duration);
            const y = 10 + ((100 - point[key]) * (h - 36)) / 100;
            ctx.beginPath();
            if (previous && point.timestamp - previous.timestamp < 2500) {
                ctx.moveTo(previous.x, previous.y);
                ctx.lineTo(x, y);
                ctx.strokeStyle = color;
                ctx.lineWidth = 2.5;
                ctx.stroke();
            }
            previous = { x, y, timestamp: point.timestamp };
        }
        if (previous) {
            ctx.beginPath();
            ctx.arc(previous.x, previous.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
        }
    }
};

local.tasks = function () {
    const rows = latest?.processes?.[ui.sort.value] ?? [];
    ui.tasks.replaceChildren(
        ...rows.map(item =>
            local.element(
                "tr",
                ...[
                    item.name,
                    item.pid,
                    local.percent(item.cpuPercent),
                    local.percent(item.memoryPercent)
                ].map(text => local.element("td", String(text)))
            )
        )
    );
    if (!rows.length) {
        ui.tasks.append(local.element("tr", local.element("td", "No readings")));
    }
};

local.volume = function (disk) {
    const label = disk.fileSystem + " · " + disk.mount;
    const detail = local.detail(
        label,
        local.bytes(disk.used) +
            " / " +
            local.bytes(disk.size) +
            " · " +
            local.percent(disk.percentUsed),
        disk.percentUsed
    );
    if (Number.isFinite(disk.available)) {
        if (!initialSpace.has(label)) {
            initialSpace.set(label, disk.available);
        }
        const delta = disk.available - initialSpace.get(label);
        const change =
            (delta > 0 ? "+" : delta < 0 ? "−" : "") + local.bytes(Math.abs(delta));
        detail.append(
            local.element(
                "p",
                local.bytes(disk.available) + " available · " + change + " since opening"
            )
        );
    }
    return detail;
};

local.render = function (data) {
    latest = data;
    if (data.history) {
        readings.splice(0, readings.length, ...data.history);
    }
    const { cpu, memory, network, overview, battery, diagnose, disks = [] } = data;
    const volumes = disks ?? [];
    const busiest = volumes.reduce(
        (a, b) => (a?.percentUsed > b.percentUsed ? a : b),
        null
    );
    const cores = cpu.cores ?? [];
    ui.host.textContent = overview?.hostname ?? "Local machine";
    ui.os.textContent = overview ? overview.platform + " · " + overview.arch : "";
    ui.uptime.textContent =
        "Uptime " +
        Math.floor(data.uptime / 3600) +
        "h " +
        Math.floor((data.uptime / 60) % 60) +
        "m";
    ui.time.textContent = new Date(data.timestamp).toLocaleTimeString();
    ui.warning.textContent = data.unavailable.length
        ? "Unavailable: " + data.unavailable.join(", ")
        : "";
    ui.metrics.replaceChildren(
        local.metric(
            "CPU usage",
            local.percent(cpu.percentUsed),
            cores.length ? cores.length + " logical cores" : "Processor"
        ),
        local.metric(
            "Memory",
            local.percent(memory?.percentUsed),
            local.bytes(memory?.available) + " available"
        ),
        local.metric(
            "Disk usage",
            local.percent(busiest?.percentUsed),
            busiest
                ? busiest.mount + " · " + local.bytes(busiest.available) + " available"
                : "Fullest volume"
        ),
        local.metric(
            "CPU temperature",
            cpu.temperature ? cpu.temperature + " °C" : "—",
            cpu.temperature ? "Main sensor" : "No reading"
        )
    );
    readings.push({
        timestamp: data.timestamp,
        cpu: cpu.percentUsed,
        memory: memory?.percentUsed
    });
    if (readings.length > 301) {
        readings.shift();
    }
    local.chart();
    local.tasks();
    ui.health.replaceChildren(
        local.element("strong", (diagnose.score ?? "—") + " / 10"),
        local.element("b", diagnose.status),
        ...diagnose.findings.map(item =>
            local.element("p", local.element("b", item.message), " ", item.recommendation)
        )
    );
    ui.network.replaceChildren(
        ...(network ?? []).map(item =>
            local.detail(
                item.iface,
                "↓ " +
                    local.bytes(item.download) +
                    "/s   ↑ " +
                    local.bytes(item.upload) +
                    "/s"
            )
        )
    );
    if (!network?.length) {
        ui.network.textContent = "No interface readings";
    }
    ui.specs.replaceChildren(
        local.detail(
            "System",
            overview
                ? [
                      overview.hostname,
                      overview.platform,
                      overview.release,
                      overview.arch
                  ].join(" · ")
                : "—"
        ),
        local.detail("CPU", overview?.cpu?.model ?? "—"),
        local.detail("Installed RAM", local.bytes(memory?.total)),
        local.detail("Swap used", local.bytes(memory?.swapUsed)),
        ...(data.gpu ?? []).map(gpu =>
            local.detail("GPU", [gpu.model, local.percent(gpu.utilizationGpu)].join(" · "))
        ),
        ...(data.sensors?.graphics ?? []).map(sensor =>
            local.detail(sensor.model, (sensor.gpuCelsius ?? "—") + " °C")
        ),
        local.detail(
            "Battery",
            battery?.available
                ? local.percent(battery.percent) + (battery.charging ? " · Charging" : "")
                : "Unavailable"
        )
    );
    ui.cores.replaceChildren(
        ...cores.map((value, i) =>
            local.detail("CPU " + (i + 1), local.percent(value), value)
        )
    );
    ui.disks.replaceChildren(...volumes.map(local.volume));
    if (!volumes.length) {
        ui.disks.textContent = "No volume readings";
    }
};

local.highlight = function () {
    for (const link of links) {
        link.classList.toggle("active", link.hash === (location.hash || "#overview"));
    }
};

local.connection = function () {
    const live = stream.readyState === EventSource.OPEN;
    ui.connection.textContent = paused ? "Paused" : live ? "Live" : "Reconnecting";
    ui.connection.classList.toggle("live", live && !paused);
};

local.appAction = function (item) {
    if (!item.uninstall) {
        return "—";
    }
    const button = local.element("button", "Preview");
    button.setAttribute("aria-label", "Preview uninstall command for " + item.name);
    button.onclick = () => {
        ui.commandTitle.textContent = "Uninstall command for " + item.name;
        const warning =
            item.source === "Snap"
                ? "Running this removes all installed revisions and may remove app data. Back up important files first."
                : "Check which other packages would be removed before confirming in your terminal.";
        ui.commandNote.textContent = "Copying does not run the command. " + warning;
        ui.commandText.value = item.uninstall;
        ui.copyStatus.textContent = "";
        ui.commandDialog.showModal();
    };
    return button;
};

local.dependencyCell = function (item) {
    const label = ui.appStatus.querySelector(
        'option[value="' + item.status + '"]'
    ).textContent;
    const badge = local.element("strong", label);
    badge.className = "badge " + item.status;
    const cell = local.element("td", badge);
    if (item.usedBy.length) {
        const details = local.element(
            "details",
            local.element("summary", "Used by " + item.usedBy.length)
        );
        details.ontoggle = () => {
            if (details.open && !details.querySelector("p")) {
                details.append(local.element("p", item.usedBy.join(", ")));
            }
        };
        cell.append(details);
    }
    return cell;
};

local.appRow = function (item) {
    const sizeCell = local.element("td", local.bytes(item.size));
    if (item.sharedBytes) {
        const sharedSize = local.bytes(item.sharedBytes) + " shared";
        sizeCell.append(local.element("span", sharedSize));
    }
    return local.element(
        "tr",
        local.element("td", item.name),
        local.element("td", item.source),
        local.dependencyCell(item),
        sizeCell,
        local.element("td", local.appAction(item))
    );
};

local.renderApps = function () {
    if (!inventory) {
        return;
    }
    const notes = {
        win32: "Windows · Estimated installed sizes. Apps without reported sizes are omitted.",
        darwin: "macOS · Application bundles and Homebrew formulae. Previews require a matching Homebrew package.",
        linux:
            "Linux · " +
            inventory.sources.join(", ") +
            ". Sizes exclude personal files." +
            (inventory.sources.includes("Snap")
                ? " Snap sizes include retained revisions. Shared files may remain on disk after uninstall."
                : "")
    };
    ui.appInfo.textContent = inventory.sources.length
        ? notes[inventory.platform]
        : "No supported package managers detected on this computer.";
    const query = ui.appSearch.value.trim().toLowerCase();
    const minimum = Number(ui.appSize.value) * 1024 ** 2;
    const matches = inventory.entries.filter(
        item =>
            item.size >= minimum &&
            (!ui.appStatus.value || item.status === ui.appStatus.value) &&
            (item.name.toLowerCase().includes(query) ||
                item.usedBy.some(name => name.toLowerCase().includes(query)))
    );
    const missing = inventory.unavailable;
    ui.appCount.textContent =
        (matches.length ? matches.length + " results" : "No matching packages") +
        (missing.length ? " · Unavailable: " + missing.join(", ") : "");
    ui.appRows.replaceChildren(...matches.map(local.appRow));
    ui.appList.scrollTop = 0;
};

local.loadApps = async function (refresh) {
    ui.refreshApps.disabled = true;
    ui.appInfo.textContent = "";
    ui.appCount.textContent = "Reading installed sizes…";
    ui.appRows.replaceChildren();
    inventory = null;
    try {
        const response = await fetch(refresh ? "/api/apps?refresh=1" : "/api/apps");
        if (!response.ok) {
            throw new Error();
        }
        inventory = await response.json();
        local.renderApps();
    } catch {
        ui.appCount.textContent = "Could not load packages. Select Refresh list to retry.";
    } finally {
        ui.refreshApps.disabled = false;
    }
};

const icons = [
    "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    "M2 12h5l3-9 4 18 3-9h5",
    "M4 6h16M4 12h16M4 18h16",
    "M12 2l8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6",
    "M5 5h14v14H5zM9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3",
    "M3 4h18v7H3zM3 14h18v7H3zM6 7h2M6 17h2"
];
const links = document.querySelectorAll("nav a");
links.forEach((link, index) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", icons[index]);
    svg.append(path);
    link.prepend(svg);
});
local.highlight();
window.onhashchange = local.highlight;
ui.sort.onchange = local.tasks;
ui.range.onchange = local.chart;
new ResizeObserver(local.chart).observe(ui.chart);
const stream = new EventSource("/api/live");
stream.onopen = stream.onerror = local.connection;
stream.onmessage = event => {
    if (!paused) {
        local.render(JSON.parse(event.data));
    }
};
ui.pause.onclick = () => {
    paused = !paused;
    ui.pause.textContent = paused ? "Resume" : "Pause";
    local.connection();
};

let inventory;
ui.copyCommand.onclick = async () => {
    try {
        await navigator.clipboard.writeText(ui.commandText.value);
        ui.copyStatus.textContent = "Copied. Nothing has been removed.";
    } catch {
        ui.commandText.focus();
        ui.commandText.select();
        ui.copyStatus.textContent =
            "Clipboard unavailable. Copy the selected command manually.";
    }
};

ui.appSearch.oninput = ui.appSize.onchange = local.renderApps;
ui.appStatus.onchange = () => {
    if (ui.appStatus.value === "unused") {
        ui.appSize.value = "0";
    }
    local.renderApps();
};
ui.showApps.onclick = async () => {
    ui.apps.showModal();
    ui.appSearch.focus();
    await local.loadApps(false);
};
ui.refreshApps.onclick = () => local.loadApps(true);
