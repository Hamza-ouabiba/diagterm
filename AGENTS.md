# JavaScript conventions

- Always use braces for conditionals and loops, even for a single statement. Put the body and closing brace on separate lines.
- Define private helpers on a file-scoped `const local = {};` using `local.helper = function (...) { ... };`.
- Group private helpers above public methods and event handlers.
- Define public methods on the module's named object using `sampler.sampleCpu = async function (...) { ... };` and default-export the object.
- Follow the same pattern for synchronous and asynchronous methods. Avoid standalone named function declarations.
- Always put one space between the `function` keyword and the opening parenthesis, including in `async function ()`.
- Read parsed command options from `src/utils/options.mjs`. Use `logger.log`, `logger.verbose` and `logger.error` for CLI output. Keep direct console calls inside the logger.
