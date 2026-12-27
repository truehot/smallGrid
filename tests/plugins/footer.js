(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.Plugins.Footer");

    QUnit.test("Text", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: 1 }, { a: 2 }, { a: 3 }], [{ name: "A", field: "a", width: 100 }], { Footer: { enabled: true } });
        var footer = t.find(host, ".grid-footer");

        assert.equal(footer.style.display, "block", "shown");
        assert.equal(footer.textContent, "Showing 1 to 3 of  3", "all rows");

        grid.getRowsModel().deleteRowByIndex(0);
        assert.equal(footer.textContent, "Showing 1 to 2 of  2", "after the delete");

        grid.getColumnsModel().deleteColumns();
        assert.equal(footer.textContent, "No data available", "without columns");

        grid.destroy();
    });

    QUnit.test("Grid without rows", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [], [{ name: "A", field: "a", width: 100 }], { Footer: { enabled: true } });
        assert.equal(t.find(host, ".grid-footer").style.display, "block", "shown");
        grid.destroy();
    });

    QUnit.test("Unregister", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: 1 }, { a: 2 }], [{ name: "A", field: "a", width: 100 }], { Footer: { enabled: true } });
        var footer = t.find(host, ".grid-footer");

        grid.unregisterPlugin("Footer");
        assert.ok(t.isShown(footer), "still shown");
        assert.equal(footer.textContent, "Showing 1 to 2 of  2", "keeps the last text");

        grid.getRowsModel().items.addItems([{ a: 3 }]);
        assert.equal(footer.textContent, "Showing 1 to 2 of  2", "not updated by rows");
        grid.getColumnsModel().deleteColumns();
        assert.equal(footer.textContent, "Showing 1 to 2 of  2", "not updated by columns");

        grid.destroy();
    });

    QUnit.test("Unregister after the view is destroyed", function (assert) {
        var grid = t.createGrid(t.createHost(), [{ a: 1 }], [{ name: "A", field: "a", width: 100 }], { Footer: { enabled: true } });

        grid.getView().destroy();
        grid.unregisterPlugin("Footer");
        assert.notOk(grid.isRegisteredPlugin("Footer"), "unregistered");
    });

    QUnit.test("Register after the grid is created", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: 1 }], [{ name: "A", field: "a", width: 100 }]);

        grid.registerPlugin("Footer", { enabled: true });
        grid.getRowsModel().items.addItems([{ a: 2 }]);
        assert.notOk(t.isShown(t.find(host, ".grid-footer")), "stays hidden");
        grid.destroy();
    });

    QUnit.test("Register again", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: 1 }], [{ name: "A", field: "a", width: 100 }], { Footer: { enabled: true } });
        var footer = t.find(host, ".grid-footer");

        grid.unregisterPlugin("Footer");
        grid.registerPlugin("Footer", { enabled: true });
        grid.getRowsModel().items.addItems([{ a: 2 }]);
        assert.ok(t.isShown(footer), "shown");
        assert.equal(footer.textContent, "Showing 1 to 2 of  2", "text");

        grid.destroy();
    });

    QUnit.test("Size of the grid is changed", function (assert) {
        var host = t.createHost("width:300px; height:60px;");
        var items = [];
        for (var i = 0; i < 12; i++) items.push({ a: i });
        var grid = t.createGrid(host, items, [{ name: "A", field: "a", width: 100 }], { Footer: { enabled: true } });
        var footer = t.find(host, ".grid-footer");
        assert.notEqual(footer.textContent, "Showing 1 to 12 of  12", "only a part of the rows");

        host.style.height = "600px";
        grid.getView().resize().render();
        assert.equal(footer.textContent, "Showing 1 to 12 of  12", "all rows");
        grid.destroy();
    });

    QUnit.test("Filter", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: "x" }, { a: "y" }], [{ name: "A", field: "a", width: 100 }], { Footer: { enabled: true } });
        var footer = t.find(host, ".grid-footer");

        grid.getViewModel().setFilter(new SmallGrid.Query.Filter("a").eq("no such text"));
        assert.equal(footer.textContent, "No data available", "nothing is found");
        grid.getViewModel().setFilter(new SmallGrid.Query.Filter("a").eq("y"));
        grid.getViewModel().clearFilters();
        assert.equal(footer.textContent, "Showing 1 to 2 of  2", "filter is cleared");
        grid.getRowsModel().deleteRows();
        assert.equal(footer.textContent, "No data available", "without rows");
        grid.destroy();
    });

    QUnit.test("Scroll", function (assert) {
        var host = t.createHost("width:300px; height:200px;");
        var items = [];
        for (var i = 1; i <= 100; i++) items.push({ a: i });
        var grid = t.createGrid(host, items, [{ name: "A", field: "a", width: 100 }], { Footer: { enabled: true } });
        var content = t.find(host, ".grid-content");

        function expected() {
            var texts = t.columnTexts(host, 0);
            return "Showing " + texts[0] + " to " + texts[texts.length - 1] + " of  100";
        }

        [1000, 100000, 0].forEach(function (top) {
            content.scrollTop = top;
            t.fire(content, "scroll");
            assert.equal(t.find(host, ".grid-footer").textContent, expected(), "scrolled to " + top);
        });
        assert.equal(expected().indexOf("Showing 1 to "), 0, "first rows again");
        grid.destroy();
    });

    QUnit.test("Disabled", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: 1 }], [{ name: "A", field: "a", width: 100 }]);
        assert.equal(t.find(host, ".grid-footer").textContent, "", "no text");
        assert.notOk(t.isShown(t.find(host, ".grid-footer")), "hidden");
        grid.destroy();
    });
})();
