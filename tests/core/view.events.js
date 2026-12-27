(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.View.Events");

    function create() {
        var host = t.createHost();
        var grid = t.createGrid(
            host,
            [{ a: 1, b: 2 }, { a: 3, b: 4 }],
            [{ name: "A", field: "a", width: 100, filterable: true }, { name: "B", field: "b", width: 100, formatter: "Checkbox" }]
        );
        return { host: host, grid: grid, view: grid.getView() };
    }

    QUnit.test("Cell events", function (assert) {
        var test = create();
        var types = { onCellClick: "click", onCellDblClick: "dblclick", onCellContextMenu: "contextmenu", onCellKeyDown: "keydown" };

        Object.keys(types).forEach(function (name) {
            var events = [];
            test.view[name].subscribe(function (evt) { events.push(evt); });

            t.fire(t.find(t.cell(test.host, 1, 1), "i"), types[name], { shiftKey: true });
            assert.equal(events.length, 1, name);
            assert.equal(events[0].row.item.a, 3, name + " row");
            assert.equal(events[0].column.field, "b", name + " column");
            assert.ok(events[0].event instanceof Event, name + " event of the browser");
            assert.equal(events[0].event.type, types[name], name + " event type");
            assert.equal(events[0].event.target.tagName, "I", name + " event target");
            assert.equal(events[0].event.shiftKey, true, name + " event keys");

            t.fire(t.cell(test.host, 1, 2), types[name]);
            t.fire(t.find(test.host, ".grid-content"), types[name]);
            assert.equal(events.length, 1, name + " is not sent outside of the columns");
        });
        test.grid.destroy();
    });

    QUnit.test("Header events", function (assert) {
        var test = create();
        var types = { onHeaderClick: "click", onHeaderDblClick: "dblclick", onHeaderContextMenu: "contextmenu" };

        Object.keys(types).forEach(function (name) {
            var events = [];
            test.view[name].subscribe(function (evt) { events.push(evt); });

            t.fire(t.find(test.host, ".grid-column-name"), types[name]);
            t.fire(t.find(test.host, ".grid-header-filter"), types[name]);
            assert.deepEqual(events.map(function (evt) { return evt.type; }), ["", "menu"], name + " type from the data-click-type attribute");
            assert.equal(events[0].column.field, "a", name + " column");
        });
        test.grid.destroy();
    });

    QUnit.test("Prevent default and stop propagation", function (assert) {
        var test = create();
        var target = t.cell(test.host, 0, 0);
        var outside = 0;
        function count() { outside++; }
        document.body.addEventListener("click", count);

        assert.equal(t.fire(target, "click"), true, "not prevented by default");
        assert.equal(outside, 1, "goes outside by default");

        test.view.onCellClick.subscribe(function (evt) {
            evt.preventDefault();
            evt.stopPropagation();
        });
        assert.equal(t.fire(target, "click"), false, "prevented by the subscriber");
        assert.equal(outside, 1, "stopped by the subscriber");

        document.body.removeEventListener("click", count);
        test.grid.destroy();
    });

    QUnit.test("Mousedown with ctrl or shift", function (assert) {
        var test = create();
        var target = t.cell(test.host, 0, 0);
        assert.equal(t.fire(target, "mousedown"), true, "simple");
        assert.equal(t.fire(target, "mousedown", { ctrlKey: true }), false, "ctrl");
        assert.equal(t.fire(target, "mousedown", { shiftKey: true }), false, "shift");
        test.grid.destroy();
    });

    QUnit.test("Handler container", function (assert) {
        ["Click", "Resize", "Scroll"].forEach(function (name) {
            var create = SmallGrid.Handler[name].Create;
            assert.throws(function () { create([]); }, /not defined or does not exist/, name + " without a container");
            assert.throws(function () { create([document.body, document.body]); }, /only 1 container/, name + " with two containers");
        });
    });

    QUnit.test("Resize events", function (assert) {
        var host = t.createHost(), events = [];
        host.innerHTML = "<table><tbody><tr><td></td><td><i></i></td></tr></tbody></table>";
        function add(evt) { events.push(evt); }
        var handler = SmallGrid.Handler.Resize.Create(host, {
            handlerIdentifier: "i", handleResizeStart: add, handleResize: add, handleResizeStop: add
        });
        var cell = t.findAll(host, "td")[1], left = t.position(cell).left;

        t.fireAt(t.find(host, "i"), "mousedown", left + 10, 0);
        t.fireAt(document.body, "mousemove", left + 40, 0);
        t.fireAt(document.body, "mouseup", left + 40, 0);
        assert.deepEqual(events.map(function (evt) { return evt.event.type; }), ["mousedown", "mousemove", "mouseup"], "events of the browser");
        assert.ok(events.every(function (evt) { return evt.cellElement === cell && evt.cellIndex === 1; }), "cell");
        assert.deepEqual([events[1].width, events[1].xDelta], [40, 30], "width and delta");

        handler.destroy();
        t.fireAt(t.find(host, "i"), "mousedown", left + 10, 0);
        t.fireAt(document.body, "mouseup", left + 40, 0);
        assert.equal(events.length, 3, "nothing is sent after the destroy");
    });

    QUnit.test("Scroll and wheel events", async function (assert) {
        var host = t.createHost("width:100px; height:100px; overflow:scroll;"), events = [];
        host.innerHTML = "<div style='width:900px; height:900px;'></div>";
        host.scrollTop = 50;
        function add(evt) { events.push(evt); }
        var handler = SmallGrid.Handler.Scroll.Create(host, {
            latency: 20,
            handleScrollStart: add, handleScroll: add, handleScrollStop: add,
            handleMouseWheelStart: add, handleMouseWheel: add, handleMouseWheelStop: add
        });
        assert.equal(host.scrollTop, 0, "scroll position is reset");

        await t.waitFor(function () { return events.length === 3; });
        events = [];
        host.scrollTop = 70;
        await t.waitFor(function () { return events.length === 3; });
        assert.deepEqual([events[1].scrollTop, events[1].topDelta, events[1].leftDelta, events[1].event.type], [70, 70, 0, "scroll"], "scroll");

        events = [];
        t.fire(host, "wheel", { deltaY: 30 });
        await t.waitFor(function () { return events.length === 3; });
        assert.equal(events[1].event.deltaY, 30, "wheel delta");

        events = [];
        handler.destroy();
        t.fire(host, "wheel");
        t.fire(host, "scroll");
        assert.equal(events.length, 0, "nothing is sent after the destroy");
    });

    QUnit.test("Resize handle outside of the container is ignored", function (assert) {
        var parent = t.createHost();
        parent.innerHTML = "<table><tbody><tr><td class='test-handle'>" +
            "<table class='test-container'><tbody><tr><td class='test-inside'><i class='test-handle'></i></td></tr></tbody></table>" +
            "</td></tr></tbody></table>";
        var starts = 0;
        var handler = SmallGrid.Handler.Resize.Create(t.find(parent, ".test-container"), {
            handlerIdentifier: ".test-handle",
            handleResizeStart: function () { starts++; },
            handleResizeStop: function () { }
        });

        t.fire(t.find(parent, ".test-inside"), "mousedown");
        assert.equal(starts, 0, "handle is around the container");
        t.fire(t.find(parent, "i"), "mousedown");
        assert.equal(starts, 1, "handle is in the container");
        handler.destroy();
    });
})();
