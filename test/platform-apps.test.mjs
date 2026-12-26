import test from "node:test";
import assert from "node:assert/strict";
import apps from "../src/services/apps.mjs";
import platformApps from "../src/services/platform-apps.mjs";

test("Linux selects only detected package managers and unknown systems probe nothing", async () => {
    const sources = await platformApps.sources({}, "linux", name =>
        ["rpm", "pacman"].includes(name)
    );
    assert.deepEqual(Object.keys(sources), ["RPM", "Pacman"]);
    assert.deepEqual(await platformApps.sources({}, "other", () => assert.fail()), {});
});

test("Windows lists estimated sizes and restricts WinGet previews", async () => {
    const rows = ["My Editor", "Bad$Name", "Duplicate", "Duplicate"].map(DisplayName => ({
        DisplayName,
        EstimatedSize: 80
    }));
    for (const available of [true, false]) {
        const sources = await platformApps.sources(
            {},
            "win32",
            name => available && name === "winget.exe",
            async () => JSON.stringify(rows)
        );
        const { entries } = await apps.collect(sources);
        assert.equal(entries[0].size, 81920);
        assert.deepEqual(
            entries.map(item => item.uninstall),
            [
                available ? 'winget uninstall --exact --name "My Editor"' : null,
                null,
                null,
                null
            ]
        );
    }
});

test("macOS can measure apps without Homebrew and maps installed casks by token", async () => {
    for (const available of [true, false]) {
        const sources = await platformApps.sources(
            {},
            "darwin",
            () => available,
            async (file, args) => {
                if (file === "/usr/bin/du") {
                    return "150\t/Applications/Editor.app\n90\t/opt/homebrew/Cellar/example";
                }
                if (args[0] === "--prefix") {
                    return "/opt/homebrew";
                }
                return JSON.stringify({
                    formulae: [{ name: "example" }],
                    casks: [{ token: "editor-app", artifacts: [{ app: ["Editor.app"] }] }]
                });
            },
            async () => ["Editor.app"]
        );
        const { entries } = await apps.collect(sources);
        assert.deepEqual(
            entries.map(item => item.uninstall),
            available
                ? ["brew uninstall --cask editor-app", "brew uninstall --formula example"]
                : [null]
        );
    }
});
