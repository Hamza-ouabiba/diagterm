import blessed from "blessed";
const scr = {};

scr.createScreen = function (title) { 
    return blessed.screen({
        smartCSR: true,
        title
    });
};

scr.createBox = function (attr = {}) {
    return blessed.box({
        top: attr.top ?? 0,
        left: attr.left ?? 0,
        width: attr.width ?? "100%",
        height: attr.height ?? "100%",
        border: attr.border ?? "line",
        label: attr.label ?? "",
        tags: true
    });
}

// this is making colors using blessed color tags instead of chalk
scr.renderBar = function (value, width = 20) {
    const percentage = Math.max(0, Math.min(100, value));
    const filled = Math.round((percentage / 100) * width);
    const bar = "█".repeat(filled) + " ".repeat(width - filled);
    let color;

    if (percentage <= 30) {
        color = "green";
    } else if (percentage <= 70) {
        color = "yellow";
    } else {
        color = "red";
    }

    return `{${color}-fg}${bar}{/${color}-fg}`;
};

export default scr;