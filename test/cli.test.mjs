import test from "node:test";
import assert from "node:assert/strict";
import cli from "../src/cli.mjs";
import systemInfo from "../src/services/system-info.mjs";

async function runJson(t, ...args) {
    const output = t.mock.method(console, "log", () => {});
    await cli.createProgram().parseAsync(args, { from: "user" });
    assert.equal(output.mock.callCount(), 1);
    return JSON.parse(output.mock.calls[0].arguments[0]);
}

test("info accepts the global JSON flag", async (t) => {
    const overview = { cpu: { cores: 4 }, memory: [], disks: [] };
    t.mock.method(systemInfo, "getOverview", async () => overview);
    assert.deepEqual(await runJson(t, "--json", "info"), overview);
});

test("processes preserves sort and limit with JSON output", async (t) => {
    t.mock.method(systemInfo, "getTopProcesses", async ({ sort, limit }) => {
        assert.equal(limit, 5);
        return { sortedBy: sort, processes: [] };
    });
    assert.deepEqual(await runJson(t, "--json", "processes", "--sort", "memory", "--limit", "5"),
        { sortedBy: "memory", processes: [] });
});

test("diagnose includes the snapshot and evaluation in JSON", async (t) => {
    const snapshot = {
        memory: { percentUsed: 20 }, disks: [],
        cpu: { percentUsed: 90, temperature: null }
    };
    t.mock.method(systemInfo, "collectDiagnosticSnapshot", async () => snapshot);
    const result = await runJson(t, "--json", "diagnose");
    assert.deepEqual(result.snapshot, snapshot);
    assert.equal(result.diagnostics.healthy, false);
});

test("live dashboard rejects JSON output", async () => {
    await assert.rejects(cli.createProgram().parseAsync(["--json", "info", "--live"],
        { from: "user" }), /--json cannot be combined with --live/);
});

test("process limits must be whole numbers from 1 to 100", async () => {
    for (const value of ["0", "101", "2abc", "1.5"]) {
        await assert.rejects(cli.createProgram().parseAsync(["processes", "--limit", value],
            { from: "user" }), /--limit must be an integer/);
    }
});
