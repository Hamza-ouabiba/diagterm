import test from "node:test";
import assert from "node:assert/strict";
import format from "../src/utils/format.mjs";

test("formats byte quantities", () => {
    assert.equal(format.formatBytes(0), "0 Bytes");
    assert.equal(format.formatBytes(1024), "1 KB");
    assert.equal(format.formatBytes(1536), "1.5 KB");
    assert.equal(format.formatBytes(-1), "unavailable");
});

test("pluralizes common labels", () => {
    assert.equal(format.pluralize("disk", 1), "disk");
    assert.equal(format.pluralize("disk", 2), "disks");
    assert.equal(format.pluralize("memory", 2), "memories");
});

test("clamps percentages and handles invalid input", () => {
    assert.equal(format.clampPercentage(-2), 0);
    assert.equal(format.clampPercentage(42.5), 42.5);
    assert.equal(format.clampPercentage(120), 100);
    assert.equal(format.clampPercentage("invalid"), 0);
});
