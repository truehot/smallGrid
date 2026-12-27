(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.Plugins.ColumnResize");

    function create(plugins) {
        var host = t.createHost();
        var grid = t.createGrid(
            host,
            [{ a: 1, b: 2 }],
            [{ name: "A", field: "a", width: 100, maxWidth: 200, minWidth: 50 }, { name: "B", field: "b", width: 100, sortable: false }],
            plugins || { ColumnResize: { enabled: true } }
        );
        return { host: host, grid: grid, outer: grid.getSettings().cellOuterSize.width };
    }

    function handle(host, index) {
        return t.find(t.headerCell(host, index), ".grid-resizable-handle");
    }

    function cols(host, table) {
        return t.findAll(host, table + " col").map(function (col) {
            return parseFloat(col.style.width);
        });
    }

    function widths(grid) {
        return grid.getColumnsModel().getColumns().map(function (column) {
            return column.width;
        });
    }

    QUnit.test("Drag", function (assert) {
        var test = create(), host = test.host, outer = test.outer;
        var left = t.position(t.headerCell(host, 0)).left;
        var viewport = t.find(host, ".grid-viewport");
        var viewportClass = viewport.className;

        t.fireAt(document.body, "mousemove", left + 150, 0);
        assert.deepEqual(cols(host, ".grid-header-table").slice(0, 2), [100 + outer, 100 + outer], "move without mousedown is ignored");

        t.fireAt(handle(host, 0), "mousedown", left + 100, 0);
        assert.equal(viewport.className, viewportClass + (viewportClass ? " " : "") + "grid-cursor-resize disable-text-selection", "cursor is changed");
        assert.ok(t.headerCell(host, 0).classList.contains("grid-cursor-pointer-disabled"), "pointer of the header is disabled");
        assert.notOk(t.headerCell(host, 0).classList.contains("grid-cursor-pointer"), "pointer of the header is removed");
        assert.notOk(t.headerCell(host, 1).classList.contains("grid-cursor-pointer-disabled"), "header without the pointer is not changed");
        assert.ok(t.headerCell(host, 2).classList.contains("grid-cell-column-last-disabled"), "last header cell");
        assert.ok(t.cell(host, 0, 2).classList.contains("grid-cell-column-last-disabled"), "last cell");
        assert.equal(cols(host, ".grid-header-table")[2], document.documentElement.clientWidth, "last header column takes the window width without the scrollbar");
        assert.equal(cols(host, ".grid-content-table")[2], document.documentElement.clientWidth, "last content column takes the window width without the scrollbar");

        t.fireAt(document.body, "mousemove", left + 130, 0);
        assert.equal(cols(host, ".grid-header-table")[0], 130 + outer, "header follows the mouse");
        assert.equal(cols(host, ".grid-content-table")[0], 130 + outer, "content follows the mouse");
        assert.deepEqual(widths(test.grid), [100, 100], "model is not changed yet");

        t.fireAt(document.body, "mousemove", left + 900, 0);
        assert.equal(cols(host, ".grid-header-table")[0], 200 + outer, "maxWidth");
        t.fireAt(document.body, "mousemove", left + 5, 0);
        assert.equal(cols(host, ".grid-header-table")[0], 50 + outer, "minWidth");
        t.fireAt(document.body, "mousemove", left - 20, 0);
        assert.equal(cols(host, ".grid-header-table")[0], 50 + outer, "negative width is ignored");

        t.fireAt(document.body, "mousemove", left + 140, 0);
        t.fireAt(document.body, "mouseup", left + 140, 0);
        assert.deepEqual(widths(test.grid), [140, 100], "model is changed");
        assert.deepEqual(cols(host, ".grid-content-table").slice(0, 2), [140 + outer, 100 + outer], "columns are rendered");
        assert.equal(viewport.className, viewportClass, "cursor is restored");
        assert.ok(t.headerCell(host, 0).classList.contains("grid-cursor-pointer"), "pointer of the header is restored");

        t.fireAt(document.body, "mousemove", left + 180, 0);
        assert.deepEqual(widths(test.grid), [140, 100], "move after mouseup is ignored");

        test.grid.destroy();
    });

    QUnit.test("Second column", function (assert) {
        var test = create(), host = test.host;
        var left = t.position(t.headerCell(host, 1)).left;
        t.fireAt(handle(host, 1), "mousedown", left + 100, 0);
        t.fireAt(document.body, "mousemove", left + 160, 0);
        t.fireAt(document.body, "mouseup", left + 160, 0);
        assert.deepEqual(widths(test.grid), [100, 160], "only the second column is changed");
        test.grid.destroy();
    });

    QUnit.test("Mousedown without a move", function (assert) {
        var test = create(), host = test.host;
        t.fire(handle(host, 0), "mousedown");
        t.fire(document.body, "mouseup");
        assert.deepEqual(widths(test.grid), [100, 100], "width is not changed");
        assert.ok(t.headerCell(host, 0).classList.contains("grid-cursor-pointer"), "pointer of the header is restored");
        assert.ok(t.headerCell(host, 2).classList.contains("grid-cell-column-last"), "last header cell is restored");
        assert.ok(t.cell(host, 0, 2).classList.contains("grid-cell-column-last"), "last cell is restored");
        test.grid.destroy();
    });

    QUnit.test("Unregister after a resize", function (assert) {
        var test = create(), host = test.host;
        t.fire(handle(host, 0), "mousedown");
        t.fire(document.body, "mouseup");

        test.grid.unregisterPlugin("ColumnResize");
        assert.equal(t.findAll(host, ".grid-header-table td").length, 3, "header cells are kept");
        assert.equal(t.findAll(host, ".grid-header-table col").length, 3, "header columns are kept");
        assert.equal(t.findAll(host, ".grid-content-table col").length, 3, "content columns are kept");
        assert.equal(t.findAll(host, ".grid-content-table td").length, 3, "cells are kept");

        var left = t.position(t.headerCell(host, 0)).left;
        t.fireAt(handle(host, 0), "mousedown", left + 100, 0);
        t.fireAt(document.body, "mousemove", left + 150, 0);
        t.fireAt(document.body, "mouseup", left + 150, 0);
        assert.deepEqual(widths(test.grid), [100, 100], "width is not changed any more");
        test.grid.destroy();
    });

    QUnit.test("Only the handle starts the resize", function (assert) {
        var test = create(), host = test.host;
        var left = t.position(t.headerCell(host, 0)).left;
        t.fireAt(t.find(host, ".grid-column-name"), "mousedown", left + 10, 0);
        t.fireAt(document.body, "mousemove", left + 150, 0);
        t.fireAt(document.body, "mouseup", left + 150, 0);
        assert.deepEqual(widths(test.grid), [100, 100], "width is not changed");
        test.grid.destroy();
    });

    QUnit.test("Disabled", function (assert) {
        var test = create({}), host = test.host;
        var left = t.position(t.headerCell(host, 0)).left;
        t.fireAt(handle(host, 0), "mousedown", left + 100, 0);
        t.fireAt(document.body, "mousemove", left + 150, 0);
        t.fireAt(document.body, "mouseup", left + 150, 0);
        assert.deepEqual(widths(test.grid), [100, 100], "width is not changed");
        test.grid.destroy();
    });
})();
