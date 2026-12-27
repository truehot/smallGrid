(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.Plugins.ColumnFilterMenu");

    function create() {
        var host = t.createHost();
        var grid = t.createGrid(
            host,
            [{ name: "Anna", age: 20 }, { name: "Boris", age: 30 }, { name: "Anton", age: 40 }, { name: "Clara", age: 50 }],
            [{ name: "Name", field: "name", width: 100, filterable: true }, { name: "Age", field: "age", width: 100, filterable: true }],
            { ColumnFilterMenu: { enabled: true } }
        );
        return { host: host, grid: grid };
    }

    function icon(host, columnIndex) {
        return t.find(t.headerCell(host, columnIndex), ".grid-header-filter");
    }

    function setField(host, name, value) {
        t.find(host, ".grid-header-menu [name='" + name + "']").value = value;
    }

    QUnit.test("Opens and closes", function (assert) {
        var test = create(), host = test.host;
        assert.equal(t.findAll(host, ".grid-window").length, 0, "no menu before the click");

        t.fire(icon(host, 0), "click");
        var menu = t.find(host, ".grid-window");
        assert.ok(t.isShown(menu), "opened by the click on the icon");
        assert.equal(menu.className, "grid-window grid-window-" + test.grid.getColumnsModel().getColumns()[0].id, "class name has the column id");

        var fields = t.findAll(menu, "form [name]").map(function (field) {
            return field.name + "=" + field.value;
        });
        assert.deepEqual(fields, ["type1=contains", "value1=", "operator=and", "type2=contains", "value2=", "Filter=Filter", "Clear=Clear"], "form fields");

        t.fire(t.find(menu, "[name='value1']"), "click");
        assert.ok(t.isShown(menu), "stays open after the click inside");

        t.fire(document.body, "click");
        assert.notOk(t.isShown(menu), "closed by the click outside");

        t.fire(icon(host, 0), "click");
        assert.ok(t.isShown(menu), "opened again");
        assert.equal(t.findAll(host, ".grid-window").length, 1, "the same menu is used");

        t.fire(icon(host, 0), "click");
        assert.notOk(t.isShown(menu), "closed by the second click on the icon");

        t.fire(icon(host, 0), "click");
        t.fire(icon(host, 1), "click");
        assert.notOk(t.isShown(menu), "closed when the menu of the other column is opened");
        assert.ok(t.isShown(t.findAll(host, ".grid-window")[1]), "menu of the other column is opened");

        test.grid.destroy();
    });

    QUnit.test("Position", function (assert) {
        var test = create(), host = test.host;
        var target = icon(host, 1);
        t.fire(target, "click");

        var style = window.getComputedStyle(target);
        var height = target.offsetHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - parseFloat(style.borderTopWidth) - parseFloat(style.borderBottomWidth);
        var menu = t.position(t.find(host, ".grid-window"));

        assert.ok(Math.abs(menu.left - t.position(target).left) < 1, "left side of the icon");
        assert.ok(Math.abs(menu.top - t.position(target).top - height) < 1, "under the icon");

        test.grid.destroy();
    });

    QUnit.test("Position near the right side of the grid", function (assert) {
        var host = t.createHost("position:fixed; left:200px; top:0; width:300px; height:300px;");
        var grid = t.createGrid(
            host,
            [{ a: 1, b: 2 }],
            [{ name: "A", field: "a", width: 230 }, { name: "B", field: "b", width: 40, filterable: true }],
            { ColumnFilterMenu: { enabled: true } }
        );
        var target = icon(host, 1);
        t.fire(target, "click");

        var menu = t.find(host, ".grid-window");
        assert.ok(t.position(menu).left < t.position(target).left, "menu is moved to the left");
        assert.ok(t.position(menu).left + menu.offsetWidth <= t.position(target).left + target.offsetWidth + 1, "menu ends at the icon");

        grid.destroy();
    });

    QUnit.test("Filters rows", function (assert) {
        var test = create(), host = test.host;
        var menu;

        function open() {
            t.fire(icon(host, 0), "click");
            menu = t.find(host, ".grid-window");
        }

        open();
        setField(host, "value1", "An");
        t.find(menu, "[name='Filter']").click();
        assert.deepEqual(t.columnTexts(host, 0), ["Anna", "Anton"], "one condition");
        assert.notOk(t.isShown(menu), "menu is closed");
        assert.ok(t.headerCell(host, 0).classList.contains("grid-header-filter-active"), "column is marked");
        assert.notOk(t.headerCell(host, 1).classList.contains("grid-header-filter-active"), "other column is not marked");

        open();
        assert.equal(t.find(menu, "[name='value1']").value, "An", "value is kept");
        setField(host, "type1", "startswith");
        setField(host, "value1", "Bo");
        t.find(menu, "[name='Filter']").click();
        assert.deepEqual(t.columnTexts(host, 0), ["Boris"], "other condition");

        open();
        t.find(menu, "[name='Clear']").click();
        assert.deepEqual(t.columnTexts(host, 0), ["Anna", "Boris", "Anton", "Clara"], "filter is cleared");
        assert.notOk(t.isShown(menu), "menu is closed after the clear");
        assert.equal(t.find(menu, "[name='value1']").value, "", "form is cleared");

        test.grid.destroy();
    });

    QUnit.test("Filters rows by two conditions", function (assert) {
        var test = create(), host = test.host;

        function filter(fields) {
            t.fire(icon(host, 0), "click");
            Object.keys(fields).forEach(function (name) {
                setField(host, name, fields[name]);
            });
            t.find(host, ".grid-header-menu [name='Filter']").click();
            return t.columnTexts(host, 0);
        }

        assert.deepEqual(filter({ type1: "startswith", value1: "An", operator: "and", type2: "contains", value2: "to" }), ["Anton"], "and");
        assert.notOk(t.isShown(t.find(host, ".grid-window")), "menu is closed");
        assert.deepEqual(filter({ type1: "eq", value1: "Boris", operator: "or", type2: "endswith", value2: "ra" }), ["Boris", "Clara"], "or");
        assert.deepEqual(filter({ type1: "doesnotcontain", value1: "o", operator: "and", type2: "neq", value2: "Clara" }), ["Anna"], "negative conditions");
        assert.deepEqual(filter({ type1: "contains", value1: "", operator: "and", type2: "contains", value2: "nn" }), ["Anna"], "only the second value");
        assert.deepEqual(filter({ type1: "contains", value1: "or", value2: "" }), ["Boris"], "one condition again");

        t.fire(icon(host, 0), "click");
        t.find(host, ".grid-header-menu [name='Clear']").click();
        assert.deepEqual(t.columnTexts(host, 0), ["Anna", "Boris", "Anton", "Clara"], "filter is cleared");
        test.grid.destroy();
    });

    QUnit.test("Mark of the filtered column", function (assert) {
        var test = create(), host = test.host;

        function press(name) {
            t.fire(icon(host, 0), "click");
            t.find(host, ".grid-header-menu [name='" + name + "']").click();
        }

        function isMarked() {
            return t.headerCell(host, 0).classList.contains("grid-header-filter-active");
        }

        press("Filter");
        press("Filter");
        assert.ok(isMarked(), "marked");
        press("Clear");
        assert.notOk(isMarked(), "not marked after the clear");
        press("Filter");
        assert.ok(isMarked(), "marked again");
        test.grid.destroy();
    });

    QUnit.test("Special characters", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: "C:\\dir" }, { a: "C:/dir" }], [{ name: "A", field: "a", width: 100, filterable: true }], { ColumnFilterMenu: { enabled: true } });
        t.fire(icon(host, 0), "click");
        setField(host, "value1", "\\");
        t.find(host, ".grid-header-menu [name='Filter']").click();
        assert.deepEqual(t.columnTexts(host, 0), ["C:\\dir"], "backslash");
        grid.destroy();
    });

    QUnit.test("Disabled", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: 1 }], [{ name: "A", field: "a", width: 100, filterable: true }]);
        t.fire(icon(host, 0), "click");
        assert.equal(t.findAll(host, ".grid-window").length, 0, "menu is not created");
        grid.destroy();
    });
})();
