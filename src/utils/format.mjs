const format = {};

format.formatBytes = function (bytes, decimals = 2) {
    if (!Number.isFinite(bytes) || bytes < 0) {
        return "unavailable";
    }
    if (bytes === 0) {
        return "0 Bytes";
    }
    const units = ["Bytes", "KB", "MB", "GB", "TB", "PB"];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const precision = Math.max(0, decimals);
    return `${Number((bytes / (1024 ** index)).toFixed(precision))} ${units[index]}`;
};

format.pluralize = function (word, count) {
    if (count === 1) {
        return word;
    }
    if (word.endsWith("y")) {
        return `${word.slice(0, -1)}ies`;
    }
    if (/(s|x|ch|sh)$/.test(word)) {
        return `${word}es`;
    }
    return `${word}s`;
};

format.clampPercentage = function (value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? Math.max(0, Math.min(100, numeric)) : 0;
};

export default format;
