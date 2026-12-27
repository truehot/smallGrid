(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.Settings.Values");

    QUnit.test("Merge", function (assert) {
        var options = {
            showLastColumn: undefined,
            renderDelay: 0,
            header: { height: 33 },
            plugins: { CellEdit: { enabled: undefined, editOnClick: true }, Custom: { list: [1, 2], callback: null } }
        };
        var settings = SmallGrid.Settings.Create(options);

        assert.strictEqual(settings.showLastColumn, true, "undefined does not replace the default value");
        assert.strictEqual(settings.plugins.CellEdit.enabled, true, "undefined does not replace the nested default value");
        assert.strictEqual(settings.plugins.CellEdit.editOnClick, true, "nested value");
        assert.strictEqual(settings.plugins.CellEdit.autoFocus, true, "nested default value is kept");
        assert.deepEqual(settings.header, { height: 33, disableTextSelection: true }, "nested object is merged");
        assert.strictEqual(settings.plugins.Custom.callback, null, "null is copied");
        assert.deepEqual(settings.plugins.Custom.list, [1, 2], "array is copied");
        assert.notEqual(settings.plugins.Custom.list, options.plugins.Custom.list, "array is a copy");
        assert.notEqual(settings.plugins.Custom, options.plugins.Custom, "object is a copy");
        assert.deepEqual(options.header, { height: 33 }, "options are not changed");
    });

    QUnit.test("Grids do not share settings", function (assert) {
        var first = SmallGrid.Settings.Create(), second = SmallGrid.Settings.Create();
        first.plugins.CellEdit.enabled = false;
        first.header.height = 99;
        assert.equal(second.plugins.CellEdit.enabled, true, "plugins");
        assert.equal(second.header.height, 20, "header");
        assert.notEqual(first.uid, second.uid, "uid");
    });

    QUnit.test("Default is a copy", function (assert) {
        var height = SmallGrid.Settings.Default.header.height;
        SmallGrid.Settings.Default.header.height = 77;
        assert.equal(SmallGrid.Settings.Create().header.height, 20, "change of Default does not affect new grids");
        SmallGrid.Settings.Default.header.height = height;
    });

    QUnit.test("Plugin settings", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [], []);
        grid.registerPlugin("CellEdit", { editOnClick: true, autoFocus: undefined });
        assert.deepEqual(grid.getSettings().plugins.CellEdit, { enabled: false, editOnClick: true, autoFocus: true }, "merged with the grid settings");
        grid.destroy();
    });

    QUnit.test("Measures", function (assert) {
        var before = document.body.children.length;

        assert.equal(SmallGrid.Utils.measureMaxSupportedCssHeight(), 15000000, "max css height");
        assert.deepEqual(SmallGrid.Utils.measureScrollbar(), { width: t.scrollbarWidth(), height: t.scrollbarWidth() }, "scrollbar");

        var style = document.createElement("style");
        style.textContent = "td.test-measure { padding: 1px 2px 3px 4px; border: 5px solid; border-left-width: 6px; } table.grid-content-table { border-collapse: separate; }";
        document.head.appendChild(style);
        assert.deepEqual(SmallGrid.Utils.measureCellDiff("test-measure"), { width: 17, height: 14 }, "padding and border of the cell");
        document.head.removeChild(style);

        assert.equal(document.body.children.length, before, "nothing is left in the document");
    });

    QUnit.test("Subscribers", function (assert) {
        ["Event", "Callback"].forEach(function (name) {
            var handler = SmallGrid[name].Create(), calls = 0;
            [undefined, null, "text", {}].forEach(function (value) { handler.subscribe(value); });
            handler.subscribe(function () { calls++; });
            handler.notify({});
            assert.equal(calls, 1, name + " takes only functions");
        });
    });
})();
