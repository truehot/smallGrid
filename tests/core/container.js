(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.Container");

    var items = [{ a: 1, b: 2 }, { a: 3, b: 4 }];
    var columns = [{ name: "A", field: "a", width: 100 }, { name: "B", field: "b", width: 100 }];

    function manyItems(count) {
        var result = [];
        for (var i = 0; i < count; i++) result.push({ a: i, b: -i });
        return result;
    }

    QUnit.test("Accepts an element, a selector and a list", function (assert) {
        var host = t.createHost();
        host.id = "test-container";

        [host, "#test-container", document.querySelectorAll("#test-container"), { 0: host, length: 1 }].forEach(function (container, index) {
            var grid = SmallGrid.Grid.Create(container, items, columns);
            assert.deepEqual(t.columnTexts(host, 0), ["1", "3"], "container " + index);
            grid.destroy();
        });
    });

    QUnit.test("Accepts a form, which has its own length", function (assert) {
        var form = document.createElement("form");
        form.style.cssText = "width:500px; height:300px;";
        form.innerHTML = "<input><input>";
        document.getElementById("qunit-fixture").appendChild(form);

        var grid = t.createGrid(form, items, columns);
        assert.deepEqual(t.columnTexts(form, 0), ["1", "3"], "rows");
        grid.destroy();
    });

    QUnit.test("Wrong container", function (assert) {
        t.createHost().className = "test-same-class";
        t.createHost().className = "test-same-class";

        [undefined, null, "#test-no-such-container", []].forEach(function (container) {
            assert.throws(function () {
                SmallGrid.Grid.Create(container, items, columns);
            }, /Container is not defined or does not exist in the DOM/, "container " + JSON.stringify(container));
        });

        assert.throws(function () {
            SmallGrid.Grid.Create(".test-same-class", items, columns);
        }, /There should be only 1 container/, "two containers");
    });

    QUnit.test("Handlers check the container", function (assert) {
        ["Click", "Resize", "Scroll"].forEach(function (name) {
            assert.throws(function () {
                SmallGrid.Handler[name].Create([], {});
            }, /Container is not defined/, name + " without a container");
            assert.throws(function () {
                SmallGrid.Handler[name].Create([t.createHost(), t.createHost()], {});
            }, /only 1 container/, name + " with two containers");
        });
    });

    [
        { name: "simple", style: "width:500px; height:300px;", width: 500, height: 300 },
        { name: "hidden", style: "width:500px; height:300px; display:none;", width: 500, height: 300 },
        { name: "fraction of a pixel, down", style: "width:333.3px; height:200.3px;", width: 333, height: 200 },
        { name: "fraction of a pixel, up", style: "width:333.7px; height:200.7px;", width: 334, height: 201 },
        { name: "padding and border", style: "width:500px; height:300px; padding:10px; border:3px solid;", width: 500, height: 300 },
        { name: "padding and border inside", style: "width:500px; height:300px; padding:10px; border:3px solid; box-sizing:border-box;", width: 474, height: 274 },
        { name: "transform", style: "width:500px; height:300px; transform:scale(0.5);", width: 500, height: 300 }
    ].forEach(function (data) {
        QUnit.test("Size: " + data.name, function (assert) {
            var host = t.createHost(data.style);
            var grid = t.createGrid(host, items, columns);
            var settings = grid.getSettings();
            var height = data.height - settings.header.height - settings.cellOuterSize.height;

            assert.deepEqual(grid.getView().getContentSize(), { width: data.width, height: height }, "content size");
            assert.equal(t.find(host, ".grid-content").style.height, height + "px", "content height");
            assert.equal(t.find(host, ".grid-header").style.width, data.width + "px", "header width");
            grid.destroy();
        });
    });

    QUnit.test("Size: hidden parent", function (assert) {
        var parent = t.createHost("display:none;");
        var host = document.createElement("div");
        parent.appendChild(host);
        var grid = t.createGrid(host, items, columns);
        assert.deepEqual(grid.getView().getContentSize(), { width: 0, height: 0 }, "size is unknown");

        parent.style.display = "block";
        host.style.cssText = "width:500px; height:300px;";
        grid.getView().resize();
        assert.equal(grid.getView().getContentSize().width, 500, "width after the resize");
        grid.destroy();
    });

    QUnit.test("Bigger container is filled with rows and columns", function (assert) {
        var many = [];
        for (var i = 0; i < 20; i++) many.push({ name: "C" + i, field: "a", width: 100 });
        var host = t.createHost("width:100px; height:60px;");
        var grid = t.createGrid(host, manyItems(100), many);

        host.style.width = "1000px";
        host.style.height = "600px";
        grid.getView().resize().render();

        var last = t.position(t.find(host, ".grid-content-table"));
        var table = t.find(host, ".grid-content-table");
        assert.ok(last.top + table.offsetHeight >= t.position(host).top + 600, "rows");
        assert.ok(last.left + table.offsetWidth >= t.position(host).left + 1000, "columns");
        grid.destroy();
    });

    function filledAfterShow(name, hide, show) {
        QUnit.test("Shown after the creation: " + name, function (assert) {
            var done = assert.async();
            var parent = t.createHost("width:500px; height:300px;");
            var host = document.createElement("div");
            host.style.cssText = "width:100%; height:100%;";
            parent.appendChild(host);
            hide(parent, host);

            var grid = t.createGrid(host, manyItems(100), columns);
            show(parent, host);

            t.waitFor(function () {
                return grid.getView().getContentSize().width === 500;
            }).then(function () {
                var table = t.find(host, ".grid-content-table");
                assert.ok(t.position(table).top + table.offsetHeight >= t.position(host).top + 300, "container is filled with rows");
                assert.ok(t.columnTexts(host, 0).length < 40, "only visible rows are rendered");
                assert.ok(grid.getView().isVerticalScrollVisible(), "scrollbar");
            }, function (error) {
                assert.ok(false, error.message);
            }).then(function () {
                grid.destroy();
                done();
            });
        });
    }

    filledAfterShow("hidden parent", function (parent) {
        parent.style.display = "none";
    }, function (parent) {
        parent.style.display = "block";
    });

    filledAfterShow("hidden container", function (parent, host) {
        host.style.display = "none";
    }, function (parent, host) {
        host.style.display = "block";
    });

    filledAfterShow("container outside of the document", function (parent, host) {
        parent.removeChild(host);
    }, function (parent, host) {
        parent.appendChild(host);
    });

    QUnit.test("Shown after the destroy", function (assert) {
        var done = assert.async();
        var parent = t.createHost("display:none; width:500px; height:300px;");
        var host = document.createElement("div");
        parent.appendChild(host);
        var resized = 0;
        var grid = t.createGrid(host, items, columns);
        grid.getView().onViewResized.subscribe(function () { resized++; });
        grid.destroy();
        parent.style.display = "block";

        setTimeout(function () {
            assert.equal(resized, 0, "grid is not measured");
            assert.equal(host.innerHTML, "", "container is empty");
            done();
        }, 100);
    });

    QUnit.test("Visible container is measured once", function (assert) {
        var done = assert.async();
        var host = t.createHost();
        var grid = t.createGrid(host, items, columns);
        var resized = 0;
        grid.getView().onViewResized.subscribe(function () { resized++; });
        host.style.width = "400px";

        setTimeout(function () {
            assert.equal(resized, 0, "own resize of a visible container is not tracked");
            grid.destroy();
            done();
        }, 100);
    });

    QUnit.test("Scrollbars", function (assert) {
        var bar = t.scrollbarWidth();
        var host = t.createHost("width:300px; height:200px;");
        var grid = t.createGrid(host, manyItems(100), [{ name: "A", field: "a", width: 250 }, { name: "B", field: "b", width: 250 }]);
        var view = grid.getView();
        var content = t.find(host, ".grid-content"), header = t.find(host, ".grid-header");

        assert.ok(view.isVerticalScrollVisible() && view.isHorisontalScrollVisible(), "both are visible");
        assert.equal(content.style.overflow, "auto", "overflow");
        assert.equal(header.style.width, (300 - bar) + "px", "header does not cover the scrollbar");
        assert.equal(t.find(host, ".grid-header-wrap").style.width, t.find(host, ".grid-content-wrap").style.width, "header and content have the same width");

        content.scrollLeft = 120;
        content.scrollTop = 500;
        t.fire(content, "scroll");
        assert.equal(header.scrollLeft, 120, "header is scrolled with the content");
        assert.ok(parseInt(t.columnTexts(host, 0)[0], 10) > 10, "first rows are not rendered");
        assert.ok(t.columnTexts(host, 0).length < 30, "only visible rows are rendered");
        assert.ok(parseFloat(t.find(host, ".grid-content-table").style.top) > 0, "table is moved down");

        grid.getRowsModel().deleteRows();
        grid.getColumnsModel().deleteColumns();
        assert.equal(content.style.overflow, "hidden", "scrollbars are hidden without the data");
        assert.equal(header.style.width, "300px", "header takes the full width");
        grid.destroy();
    });

    QUnit.test("Container is narrower than the scrollbar", function (assert) {
        var host = t.createHost("width:300px; height:100px;");
        var grid = t.createGrid(host, manyItems(50), columns);
        host.style.width = "5px";
        grid.getView().resize();
        assert.equal(t.find(host, ".grid-header").style.width, Math.max(5 - t.scrollbarWidth(), 0) + "px", "header width is not negative");
        grid.destroy();
    });

    QUnit.test("Very big content", function (assert) {
        var host = t.createHost("width:300px; height:200px;");
        var grid = t.createGrid(host, manyItems(1000), columns, {}, { maxSupportedCssHeight: 5000 });
        var content = t.find(host, ".grid-content");
        assert.equal(t.find(host, ".grid-content-wrap").style.height, "5000px", "height is limited");

        content.scrollTop = 5000;
        t.fire(content, "scroll");
        assert.equal(t.columnTexts(host, 0).pop(), "999", "last row is reached");
        grid.destroy();
    });

    QUnit.test("Destroy and create again", function (assert) {
        var host = t.createHost();
        host.className = "own-class";
        var clicks = 0;
        var before = document.body.children.length;

        for (var i = 0; i < 3; i++) {
            var grid = SmallGrid.Grid.Create(host, items, columns);
            grid.getView().onCellClick.subscribe(function () { clicks++; });
            assert.deepEqual(t.columnTexts(host, 0), ["1", "3"], "rows");
            assert.equal(host.children.length, 1, "one grid in the container");
            assert.ok(host.classList.contains(grid.getSettings().uid), "uid class");

            clicks = 0;
            t.fire(t.cell(host, 0, 0), "click");
            assert.equal(clicks, 1, "one click event");

            var oldCell = t.cell(host, 0, 0);
            grid.destroy();
            assert.equal(host.innerHTML, "", "container is empty");
            assert.equal(host.className, "own-class", "container class");
            t.fire(oldCell, "click");
            t.fire(document.body, "mousemove");
            t.fire(document.body, "mouseup");
            assert.equal(clicks, 1, "no events after the destroy");
        }

        assert.equal(document.body.children.length, before, "nothing is left in the document");
    });

    QUnit.test("Size: border-box on the page", function (assert) {
        var style = document.createElement("style");
        style.textContent = "* { box-sizing: border-box; }";
        document.head.appendChild(style);

        try {
            var host = t.createHost("width:526px; height:326px; padding:10px; border:3px solid;");
            var grid = t.createGrid(host, items, columns);
            var settings = grid.getSettings();
            var height = 300 - settings.header.height - settings.cellOuterSize.height;

            assert.deepEqual(grid.getView().getContentSize(), { width: 500, height: height }, "content size");
            assert.equal(t.find(host, ".grid-content").style.height, height + "px", "content height");
            assert.equal(t.find(host, ".grid-header").style.width, "500px", "header width");
            assert.equal(t.find(host, ".grid-viewport").offsetWidth, 500, "viewport width");
            grid.destroy();
        } finally {
            document.head.removeChild(style);
        }
    });

    QUnit.test("uid: empty and two classes", function (assert) {
        var host = t.createHost();
        host.className = "own-class";

        var grid = t.createGrid(host, items, columns, {}, { uid: "" });
        assert.equal(host.className, "own-class", "empty uid is not added");
        grid.destroy();
        assert.equal(host.className, "own-class", "empty uid is not removed");

        grid = t.createGrid(host, items, columns, {}, { uid: "first-uid second-uid" });
        assert.ok(host.classList.contains("first-uid") && host.classList.contains("second-uid"), "two classes are added");
        assert.deepEqual(t.columnTexts(host, 0), ["1", "3"], "rows");
        grid.destroy();
        assert.equal(host.className, "own-class", "two classes are removed");
    });
})();

(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.Grid.Data");

    QUnit.test("Rows are replaced, cleared and added", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: 1 }, { a: 2 }], [{ name: "A", field: "a", width: 100 }], { Footer: { enabled: true } });
        var rows = grid.getRowsModel();
        var footer = t.find(host, ".grid-footer");

        rows.deleteRows();
        assert.deepEqual(t.columnTexts(host, 0), [], "cleared");
        assert.equal(footer.textContent, "No data available", "footer without rows");

        rows.addRows([rows.createRow({ a: 3 }), rows.createRow({ a: 4 })]);
        assert.deepEqual(t.columnTexts(host, 0), ["3", "4"], "added");
        assert.equal(footer.textContent, "Showing 1 to 2 of  2", "footer");

        rows.items.setItems([{ a: 5 }]);
        assert.deepEqual(t.columnTexts(host, 0), ["5"], "replaced");
        grid.destroy();
    });
})();
