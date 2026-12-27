(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.Core.Standalone");

    QUnit.test("Creates and renders rows without plugins", function (assert) {
        var host = t.createHost("width:400px; height:200px;");
        var items = [];
        for (var i = 1; i <= 100; i++) {
            items.push({ name: "Row " + i, value: i * 10 });
        }
        var columns = [
            { name: "Name", field: "name", width: 150 },
            { name: "Value", field: "value", width: 150 }
        ];

        var grid = SmallGrid.Grid.Create(host, items, columns);

        assert.deepEqual(Object.keys(grid.getPlugins()), [], "no plugins are registered");
        assert.strictEqual(grid.isRegisteredPlugin("ColumnSort"), false, "unloaded plugin is not registered");
        assert.equal(t.headerCell(host, 0).textContent, "Name", "first header is rendered");
        assert.equal(t.headerCell(host, 1).textContent, "Value", "second header is rendered");
        assert.equal(t.cell(host, 0, 0).textContent, "Row 1", "first row is rendered");
        assert.equal(t.cell(host, 0, 1).textContent, "10", "cell value is rendered");

        assert.throws(function () {
            grid.registerPlugin("ColumnSort");
        }, TypeError, "explicit registration of an unloaded plugin still throws");

        grid.destroy();
        assert.equal(host.innerHTML, "", "destroy cleans up the container");
    });

    QUnit.test("Scrolls vertically and horizontally without plugins", function (assert) {
        var host = t.createHost("width:300px; height:180px;");
        var items = [];
        for (var i = 1; i <= 200; i++) {
            items.push({ c1: "A" + i, c2: "B" + i, c3: "C" + i, c4: "D" + i });
        }
        var columns = [
            { name: "C1", field: "c1", width: 140 },
            { name: "C2", field: "c2", width: 140 },
            { name: "C3", field: "c3", width: 140 },
            { name: "C4", field: "c4", width: 140 }
        ];

        var grid = SmallGrid.Grid.Create(host, items, columns);
        var content = t.find(host, ".grid-content");
        var header = t.find(host, ".grid-header");

        content.scrollTop = 1000;
        t.fire(content, "scroll");
        assert.notEqual(t.cell(host, 0, 0).textContent, "A1", "vertical scroll updates rendered rows");

        content.scrollLeft = 200;
        t.fire(content, "scroll");
        assert.equal(header.scrollLeft, 200, "horizontal scroll syncs the header");

        grid.getRowsModel().deleteRowByIndex(0);
        assert.equal(grid.getRowsModel().total(), 199, "row model updates work");

        grid.destroy();
    });
})();
