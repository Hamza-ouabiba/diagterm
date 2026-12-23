import test from "node:test";
import assert from "node:assert/strict";
import monitor from "../src/server/monitor.mjs";
import server from "../src/server/server.mjs";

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

test("dashboard provides read-only JSON, static assets and a live event stream", async t => {
    const source = monitor.create({ cpu: [1000, async () => ({ percentUsed: 40 })] });
    const web = await server.start(0, source);
    t.after(() => web.close());
    const get = path => fetch(web.url + path);
    assert.match(await (await get("/")).text(), /DiagTerm/);
    assert.equal((await (await get("/api/cpu")).json()).percentUsed, 40);
    assert.equal((await (await get("/api")).json()).diagnose.score, 10);
    assert.equal((await get("/package.json")).status, 404);
    assert.equal((await get("/api/__proto__")).status, 404);
    assert.equal((await fetch(web.url, { method: "POST" })).status, 405);
    assert.equal((await fetch(web.url, { headers: { Origin: "https://example.org" } })).status, 403);
    const stream = await get("/api/live");
    const reader = stream.body.getReader();
    const first = await reader.read();
    assert.match(new TextDecoder().decode(first.value), /^data: .*"percentUsed":40/);
    await reader.cancel();
});
