(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.Plugins.ColumnPickerMenu");

    function create() {
        var host = t.createHost();
        var grid = t.createGrid(
            host,
            [{ a: 1, b: 2, c: 3 }],
            [{ name: "A", field: "a", width: 100 }, { name: "B", field: "b", width: 100 }, { name: "C", field: "c", width: 100, hidden: true }],
            { ColumnPickerMenu: { enabled: true } }
        );
        return { host: host, grid: grid };
    }

    function open(host) {
        var place = t.position(host);
        return t.fireAt(t.headerCell(host, 0), "contextmenu", place.left + 50, place.top + 15);
    }

    function boxes(host) {
        return t.findAll(host, ".grid-columnpicker-menu input");
    }

    function states(host) {
        return boxes(host).map(function (box) {
            return (box.checked ? "checked" : "unchecked") + (box.disabled ? " disabled" : "");
        });
    }

    function names(host) {
        return t.findAll(host, ".grid-column-name").map(function (name) {
            return name.textContent;
        });
    }

    QUnit.test("Opens and closes", function (assert) {
        var test = create(), host = test.host;

        assert.equal(open(host), false, "browser menu is prevented");
        var menu = t.find(host, ".grid-window");
        assert.ok(t.isShown(menu), "opened");
        assert.equal(menu.className, "grid-window grid-window-column-picker", "class name");
        assert.deepEqual(states(host), ["checked", "checked", "unchecked"], "checkboxes");

        var place = t.position(host);
        assert.deepEqual(t.position(menu), { left: place.left + 40, top: place.top + 5 }, "near the mouse");

        t.fire(t.find(menu, "label"), "mousedown");
        assert.ok(t.isShown(menu), "stays open");

        t.mouseEnter(t.find(menu, ".grid-columnpicker-menu"));
        assert.ok(t.isShown(menu), "stays open when the mouse enters");
        t.mouseLeave(t.find(menu, ".grid-columnpicker-menu"));
        assert.notOk(t.isShown(menu), "closed when the mouse leaves");

        open(host);
        assert.ok(t.isShown(t.find(host, ".grid-window")), "opened again");
        assert.equal(t.findAll(host, ".grid-window").length, 1, "one window");
        assert.equal(t.findAll(host, ".grid-columnpicker-menu").length, 1, "old menu is replaced");

        t.mouseEnter(t.find(host, ".grid-columnpicker-menu"));
        t.mouseEnter(t.find(host, ".grid-columnpicker-menu"));
        t.mouseLeave(t.find(host, ".grid-columnpicker-menu"));
        assert.notOk(t.isShown(t.find(host, ".grid-window")), "new menu is closed when the mouse leaves");

        open(host);
        t.fire(document.body, "click");
        assert.notOk(t.isShown(t.find(host, ".grid-window")), "closed by the click outside");

        test.grid.destroy();
    });

    QUnit.test("Shows and hides columns", function (assert) {
        var test = create(), host = test.host;
        assert.deepEqual(names(host), ["A", "B"], "before");

        open(host);
        boxes(host)[2].click();
        assert.deepEqual(names(host), ["A", "B", "C"], "C is shown");
        assert.ok(t.isShown(t.find(host, ".grid-window")), "menu stays open after the click");

        boxes(host)[0].click();
        assert.deepEqual(names(host), ["B", "C"], "A is hidden");

        boxes(host)[1].click();
        assert.deepEqual(names(host), ["C"], "B is hidden");
        assert.deepEqual(states(host), ["unchecked", "unchecked", "checked disabled"], "last column can not be hidden");

        open(host);
        assert.deepEqual(states(host), ["unchecked", "unchecked", "checked disabled"], "the same in the new menu");

        boxes(host)[0].click();
        assert.deepEqual(names(host), ["A", "C"], "A is shown");
        assert.deepEqual(states(host), ["checked", "unchecked", "checked"], "checkbox is enabled");

        test.grid.destroy();
    });

    QUnit.test("Last column is protected when the menu is out of date", function (assert) {
        var test = create(), host = test.host;
        open(host);
        test.grid.getPlugin("ColumnPickerMenu").hideColumnByIndex(0);
        assert.deepEqual(names(host), ["B"], "hidden by the api");

        boxes(host)[1].click();
        assert.deepEqual(names(host), ["B"], "last column is not hidden");
        assert.equal(boxes(host)[1].checked, true, "click on the checkbox is prevented");

        test.grid.getPlugin("ColumnPickerMenu").showColumnByIndex(0);
        assert.deepEqual(names(host), ["A", "B"], "shown by the api");

        test.grid.destroy();
    });

    QUnit.test("Column data is shown as text", function (assert) {
        var host = t.createHost();
        var name = "<i class='injected'>A</i> & \"B\"", id = "x\"><i class='injected'></i>";
        var grid = t.createGrid(host, [{ a: 1, b: 2 }], [{ id: id, name: name, field: "a", width: 100 }, { name: "B", field: "b", width: 100 }], { ColumnPickerMenu: { enabled: true } });
        open(host);
        assert.equal(t.findAll(host, ".injected").length, 0, "no elements from the data");
        assert.equal(t.find(host, ".grid-columnpicker-menu label").textContent.trim(), name, "name");
        boxes(host)[0].click();
        assert.deepEqual(names(host), ["B"], "the column is found by its id");
        grid.destroy();
    });

    QUnit.test("Column without a name", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: 1, "<i>": 2 }], [{ field: "a", width: 100 }, { field: "<i>", width: 100, headerFormatter: "" }], { ColumnPickerMenu: { enabled: true } });
        open(host);
        assert.deepEqual(t.findAll(host, ".grid-columnpicker-menu label").map(function (label) {
            return label.textContent.trim();
        }), ["a", "<i>"], "the field is shown");
        grid.destroy();
    });

    QUnit.test("Disabled attribute", function (assert) {
        var test = create(), host = test.host;
        open(host);
        boxes(host)[2].click();
        boxes(host)[0].click();
        boxes(host)[1].click();
        assert.deepEqual(states(host), ["unchecked", "unchecked", "checked disabled"], "one column is left");
        assert.equal(boxes(host)[2].getAttribute("disabled"), "disabled", "attribute of the last visible column");

        open(host);
        assert.equal(boxes(host)[2].getAttribute("disabled"), "disabled", "the same attribute in the new menu");

        boxes(host)[0].click();
        assert.equal(boxes(host)[2].getAttribute("disabled"), null, "attribute is removed");
        assert.equal(boxes(host)[2].disabled, false, "checkbox is enabled");

        test.grid.destroy();
    });
})();
