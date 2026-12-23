import test from "node:test";
import assert from "node:assert/strict";
import sampler from "../src/services/sampler.mjs";
import systemInfo from "../src/services/system-info.mjs";

test("excludes baseline and accepts exactly 80% high samples", async t => {
    const readings = [0, 85, 90, 95, 100, 10];
    t.mock.method(systemInfo, "getCpuUsage", async () => readings.shift());
    const stats = await sampler.sampleCpu(5, 85, async () => {});
    assert.equal(stats.highCount, 4);
    assert.equal(stats.sustained, true);
    assert.equal(stats.minimum, 10);
    assert.equal(stats.maximum, 100);
    assert.equal(stats.average, 76);
});
