import options from "./options.mjs";

const logger = {};

logger.log = function (...values) {
    console.log(...values);
};

logger.verbose = function (...values) {
    if (!options.verbose || options.live) {
        return;
    }
    if (options.json) {
        logger.error(...values); // stdout goes into file and keep any errors on terminal
        return;
    }
    logger.log(...values);
};

logger.error = function (...values) {
    console.error(...values);
};

export default logger;
