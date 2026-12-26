import test from "node:test";
import assert from "node:assert/strict";
import { stripVTControlCharacters } from "node:util";
import presenter from "../src/presenters/consolePresenter.mjs";

const local = {};

local.captureOutput = function (callback) {
    const originalLog = console.log;
    const output = [];
    console.log = (value = "") => output.push(String(value));
    try {
        callback();
    } finally {
        console.log = originalLog;
    }
    return output.join("\n");
};

test("serializes results as valid indented JSON", () => {
    const output = local.captureOutput(() =>
        presenter.displayResult({ battery: { available: false } }, { json: true })
    );

    assert.deepEqual(JSON.parse(output), {
        battery: { available: false }
    });
    assert.match(output, /\n {2}"battery"/);
});

test("renders readable sections with labels, units, and unavailable values", () => {
    const output = stripVTControlCharacters(
        local.captureOutput(() =>
            presenter.displayResult({
                cpu: {
                    model: "Example CPU",
                    temperature: null,
                    clockSpeed: 3200
                }
            })
        )
    );

    assert.match(output, /CPU/);
    assert.match(output, /Model\s+Example CPU/);
    assert.match(output, /Temperature\s+Unavailable/);
    assert.match(output, /Clock Speed\s+3200 MHz/);
    assert.doesNotMatch(output, /=>/);
});

test("renders top processes as a compact table", () => {
    const output = local.captureOutput(() =>
        presenter.displayResult({
            sortedBy: "cpu",
            processes: [
                {
                    pid: 42,
                    name: "example",
                    cpuPercent: 12.25,
                    memoryPercent: 3.5,
                    state: "running"
                }
            ]
        })
    );

    assert.match(output, /TOP PROCESSES — BY CPU/);
    assert.match(output, /PID\s+NAME\s+CPU\s+MEMORY\s+STATE/);
    assert.match(output, /42\s+example\s+12\.3%\s+3\.5%\s+running/);
});

test("renders nested object arrays as numbered cards", () => {
    const output = local.captureOutput(() =>
        presenter.displayResult({
            graphics: {
                controllers: [
                    { model: "Integrated GPU", vram: 1024 },
                    { model: "Discrete GPU", vram: 8192 }
                ],
                displays: [{ model: "Internal Display", resolutionX: 1920 }]
            }
        })
    );

    assert.match(output, /Controllers \(2\)/);
    assert.match(output, /#1[\s\S]*Integrated GPU/);
    assert.match(output, /#2[\s\S]*Discrete GPU/);
    assert.match(output, /Displays \(1\)/);
    assert.doesNotMatch(output, /\[object Object\]/);
});

test("diagnostics show CPU temperature in Celsius without clipping", () => {
    const output = local.captureOutput(() =>
        presenter.displayDiagnostics(
            {
                memory: { percentUsed: 30 },
                disks: [],
                cpu: { percentUsed: 10, temperature: 101.5 }
            },
            { healthy: false, issues: [], suggestions: [], score: 8, status: "Good" }
        )
    );
    assert.match(output, /CPU Temp: 101\.5°C/);
});
