import options from "./options.mjs";

const logger = {};

logger.log = function (...values) {
    console.log(...values);
};

logger.verbose = function (...values) {
    if (options.verbose && !options.json && !options.live) {
        logger.log(...values);
    }
};

logger.error = function (...values) {
    console.error(...values);
};

export default logger;
