import test from "node:test";
import assert from "node:assert/strict";
import diagnostics from "../src/services/diagnostics.mjs";

const healthySnapshot = {
    memory: { percentUsed: 30 },
    disks: [{ fileSystem: "C:", percentUsed: 40 }],
    cpu: { percentUsed: 20, temperature: 55 }
};

test("reports a healthy system", () => {
    assert.deepEqual(diagnostics.evaluate(healthySnapshot), {
        healthy: true,
        findings: [],
        issues: [],
        suggestions: [],
        score: 10,
        status: "Excellent"
    });
});

test("scores all resource issues independently", () => {
    const result = diagnostics.evaluate({
        memory: { percentUsed: 90 },
        disks: [{ fileSystem: "C:", percentUsed: 90 }],
        cpu: { percentUsed: 90, temperature: 90 }
    });

    assert.equal(result.healthy, false);
    assert.equal(result.issues.length, 4);
    assert.equal(result.score, 3);
    assert.equal(result.status, "Critical");
});

test("accepts an unavailable CPU temperature", () => {
    const result = diagnostics.evaluate({
        ...healthySnapshot,
        cpu: { percentUsed: 20, temperature: null }
    });
    assert.equal(result.healthy, true);
});

test("does not allow the score to become negative", () => {
    const result = diagnostics.evaluate({
        memory: { percentUsed: 100 },
        disks: Array.from({ length: 10 }, (_, index) => ({
            fileSystem: `${index}:`,
            percentUsed: 100
        })),
        cpu: { percentUsed: 100, temperature: 100 }
    });
    assert.equal(result.score, 0);
});

test("a high last sample alone does not trigger a sustained warning", () => {
    const result = diagnostics.evaluate(
        { cpu: { percentUsed: 100 } },
        { sustained: false }
    );
    assert.equal(result.score, 10);
});

test("links CPU load to high temperature and shows current consumers", () => {
    const result = diagnostics.evaluate(
        {
            cpu: { percentUsed: 10, temperature: 87 },
            memory: { percentUsed: 82, swapUsed: 1024 }
        },
        { sustained: true, average: 78, highCount: 4, values: [95, 95, 95, 95, 10] },
        { cpu: [{ name: "example", pid: 42, cpuPercent: 35 }] }
    );
    assert.equal(result.score, 4.5);
    assert.match(result.issues.join(" "), /swap/);
    assert.match(result.suggestions.join(" "), /example \(PID 42\)/);
    assert.match(result.suggestions.join(" "), /reducing the workload/);
});

test("an unavailable sensor alone cannot earn a perfect score", () => {
    const result = diagnostics.evaluate({ cpu: { temperature: null } });
    assert.equal(result.score, null);
    assert.equal(result.healthy, null);
});
