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
