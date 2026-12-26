import options from "../src/utils/options.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import cli from "../src/cli.mjs";
import systemInfo from "../src/services/system-info.mjs";

const local = {};

local.runJson = async function (t, ...args) {
    const output = t.mock.method(console, "log", () => {});
    await cli.createProgram().parseAsync(args, { from: "user" });
    assert.equal(output.mock.callCount(), 1);
    return JSON.parse(output.mock.calls[0].arguments[0]);
};

test("info accepts the global JSON flag", async t => {
    const overview = { cpu: { cores: 4 }, memory: [], disks: [] };
    t.mock.method(systemInfo, "getOverview", async () => overview);
    assert.deepEqual(await local.runJson(t, "--json", "info"), overview);
});

test("processes preserves sort and limit with JSON output", async t => {
    t.mock.method(systemInfo, "getTopProcesses", async ({ sort, limit }) => {
        assert.equal(limit, 5);
        return { sortedBy: sort, processes: [] };
    });
    assert.deepEqual(
        await local.runJson(t, "--json", "processes", "--sort", "memory", "--limit", "5"),
        { sortedBy: "memory", processes: [] }
    );
});

test("diagnose includes the snapshot and evaluation in JSON", async t => {
    const snapshot = {
        memory: { percentUsed: 20 },
        disks: [],
        cpu: { percentUsed: 90, temperature: null }
    };
    t.mock.method(systemInfo, "collectDiagnosticSnapshot", async () => snapshot);
    t.mock.method(systemInfo, "getDiagnosticProcesses", async () => ({ cpu: [] }));
    const result = await local.runJson(t, "--json", "diagnose");
    assert.deepEqual(result.snapshot, snapshot);
    assert.equal(result.diagnostics.healthy, false);
});

test("live dashboard rejects JSON output", async () => {
    await assert.rejects(
        cli.createProgram().parseAsync(["--json", "info", "--live"], { from: "user" }),
        /--json cannot be combined with --live/
    );
});

test("process limits must be whole numbers from 1 to 100", async () => {
    for (const value of ["0", "101", "2abc", "1.5"]) {
        await assert.rejects(
            cli
                .createProgram()
                .parseAsync(["processes", "--limit", value], { from: "user" }),
            /--limit must be an integer/
        );
    }
});

test("diagnose rejects incompatible flags and invalid durations", async () => {
    for (const args of [
        ["--duration", "5"],
        ["--deep", "--duration", "1"],
        ["--deep", "--duration", "2s"],
        ["--deep", "--only", "disk"]
    ]) {
        await assert.rejects(
            cli.createProgram().parseAsync(["diagnose", ...args], { from: "user" }),
            /--duration|--deep/
        );
    }
});

test("memory check survives failed process collection", async t => {
    t.mock.method(systemInfo, "collectDiagnosticSnapshot", async ({ only }) => {
        assert.equal(only, "memory");
        return { memory: { percentUsed: 80 } };
    });
    t.mock.method(systemInfo, "getDiagnosticProcesses", async () => {
        throw new Error("unavailable");
    });
    const report = await local.runJson(
        t,
        "diagnose",
        "--only",
        "memory",
        "--json",
        "--verbose"
    );
    assert.equal(report.diagnostics.processesUnavailable, true);
    assert.equal(report.diagnostics.findings[0].threshold, report.thresholds.memory);
});

test("shared options are available during collection and reset between commands", async t => {
    const output = t.mock.method(console, "log", () => {});
    const seen = [];
    t.mock.method(systemInfo, "getCpu", async () => {
        seen.push({ ...options });
        return { cpu: { cores: 4 } };
    });
    await cli
        .createProgram()
        .parseAsync(["--verbose", "cpu", "--temperature"], { from: "user" });
    assert.equal(seen[0].verbose, true);
    assert.equal(seen[0].temperature, true);
    assert.match(output.mock.calls[0].arguments[0], /Running diagterm cpu/);
    output.mock.resetCalls();
    await cli.createProgram().parseAsync(["cpu"], { from: "user" });
    assert.ok(!seen[1].verbose && !seen[1].temperature);
    assert.ok(
        output.mock.calls.every(
            call => !String(call.arguments[0]).includes("Running diagterm")
        )
    );
});
