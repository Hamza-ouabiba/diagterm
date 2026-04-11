import os from "node:os";
import chalk from "chalk";

const utl = {};

utl.formatBytes = function (bytes, decimals = 2) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

// example 2 ram => 2 rams
// example 2 disk => 2 disks
utl.formatWording = function (word, length) {
    if (length === 1) return word;

    if (word.endsWith("y")) {
        return word.slice(0, -1) + "ies";
    }
    if (word.endsWith("s") || word.endsWith("x") || word.endsWith("ch") || word.endsWith("sh")) {
        return word + "es";
    }

    return word + "s";
};

utl.displayInfo = function (data, indent = 0) {
    const space = " ".repeat(indent);

    if (data === null) {
        console.log(`${space}null`);
        return;
    }

    if (typeof data !== "object") {
        console.log(`${space}${data}`);
        return;
    }

    Object.keys(data).forEach((key) => {
        const value = data[key];

        if (Array.isArray(value)) {
            console.log(`${space}${value.length} ${utl.formatWording(key, value.length)}:`);

            value.forEach((item, index) => {
                if (typeof item === "object") {
                    console.log(`${space}  [${index}]`);
                    utl.displayInfo(item, indent + 4);
                } else {
                    console.log(`${space}  [${index}] => ${item}`);
                }
            });

        } else if (typeof value === "object" && value !== null) {
            console.log(`${space}${key}:`);
            utl.displayInfo(value, indent + 2);

        } else {
            if (key.toLowerCase().includes("size") && typeof value === "number") {
                console.log(`${space}${key} => ${utl.formatBytes(value)}`);
            } else if (key.toLowerCase().includes("speed") && typeof value === "number") {
                console.log(`${space}${key} => ${value} MHz`);
            } else {
                console.log(`${space}${key} => ${value}`);
            }
        }
    });
};

utl.drawProgressBar = function (percentage, component) {
    const width = 30;
    const units = Math.floor((percentage * width) / 100);
    const bar = "=".repeat(units) + " ".repeat(width - units);
    const display = `\r[${bar}] ${percentage}% ${component}`;
    if (percentage <= 30) { 
        this.outputSuccess(display);
    } else if (percentage <= 70) { 
        this.outputWarning(display);
    } else { 
        this.outputError(display);
    }
}

utl.outputError = function (text) {
    console.log(chalk.red(text));
}

utl.outputWarning = function (text) {
    console.log(chalk.yellowBright(text));
}

utl.outputInfo = function (text) {
    console.log(chalk.whiteBright(text));
}

utl.outputSuccess = function (text) { 
    console.log(chalk.greenBright(text));
}
export default utl;