import test from "node:test";
import assert from "node:assert/strict";
import dependencies from "../src/services/dependencies.mjs";
import apps from "../src/services/apps.mjs";

test("Snap checks bases, connections and default providers before flagging unused content", async () => {
    const items = ["base", "runtime", "theme", "orphan", "editor", "missing"].map(name => ({
        name,
        size: 10
    }));
    const snaps = items
        .slice(0, 5)
        .map(({ name }) => ({ name, type: "app", status: "active" }));
    snaps[0].type = "base";
    snaps[4].base = "base";
    snaps[4].apps = [{ name: "editor" }];
    const connections = {
        established: [{ slot: { snap: "runtime" }, plug: { snap: "editor" } }],
        plugs: [{ snap: "editor", attrs: { "default-provider": "theme:slot" } }],
        slots: snaps.map(({ name }) => ({ snap: name, interface: "content" }))
    };
    await dependencies.snap(items, async path =>
        path === "/v2/snaps" ? snaps : connections
    );
    const { entries } = await apps.collect({ Snap: async () => items });
    assert.deepEqual(
        entries.map(item => item.status),
        ["protected", "in-use", "in-use", "unused", "application", "unknown"]
    );
    for (const item of entries.slice(0, 3)) {
        assert.deepEqual(item.usedBy, ["editor"]);
    }
});

test("Debian tracks alternatives and virtual providers and avoids flagging standalone servers", async () => {
    const items = ["libfoo:amd64", "libbar", "server", "libextra", "client", "system"].map(
        name => ({
            name,
            requires: "",
            provides: "",
            size: 10,
            section: "libs",
            eligible: true
        })
    );
    items[1].provides = "virtual-bar";
    items[2].section = "database";
    items[4].requires = "libfoo:any (>= 1) | virtual-bar";
    items[5].protected = true;
    dependencies.debian(items, new Set(items.map(item => item.name)));
    const { entries } = await apps.collect({ Debian: async () => items });
    assert.deepEqual(entries[0].usedBy, ["client"]);
    assert.deepEqual(entries[1].usedBy, ["client"]);
    assert.equal(entries[2].status, "unknown");
    assert.equal(entries[3].status, "unused");
    assert.equal(entries[5].status, "protected");
    for (const index of [0, 1, 3, 5]) {
        assert.equal(entries[index].uninstall, null);
    }
});
