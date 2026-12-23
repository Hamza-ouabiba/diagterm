import test from "node:test";
import assert from "node:assert/strict";
import monitor from "../src/server/monitor.mjs";

test("monitor shares cached readings, isolates failures and avoids overlapping checks", async () => {
    let calls = 0;
    const source = monitor.create({
        cpu: [1000, async () => ({ percentUsed: ++calls })],
        sensors: [5000, async () => { throw new Error("missing"); }],
        memory: [1000, async () => ({ percentUsed: 88 })]
    });
    await Promise.all([source.refresh(0), source.refresh(1000)]);
    assert.equal(source.snapshot().cpu.percentUsed, 1);
    assert.deepEqual(source.snapshot().unavailable, ["sensors"]);
    assert.equal(source.snapshot().diagnose.findings[0].metric, "memory");
    await source.refresh(500);
    assert.equal(calls, 1);
    await source.refresh(1000);
    assert.equal(calls, 2);
});
