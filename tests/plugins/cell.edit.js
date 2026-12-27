(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.Plugins.CellEdit");

    var ENTER = 13, ESCAPE = 27;

    function create(editor, value, pluginSettings) {
        var host = t.createHost();
        var grid = t.createGrid(
            host,
            [{ a: value, b: "first" }, { a: value, b: "second" }],
            [
                { name: "A", field: "a", width: 120, editor: editor, formatter: editor === "Select" ? "Select" : undefined },
                { name: "B", field: "b", width: 100, editor: "Text" }
            ],
            { CellEdit: pluginSettings || { enabled: true, editOnClick: false, autoFocus: true } }
        );
        return { host: host, grid: grid, plugin: grid.getPlugin("CellEdit") };
    }

    function value(test, rowIndex, field) {
        return test.grid.getRowsModel().getRows()[rowIndex].item[field || "a"];
    }

    function input(host) {
        return t.find(host, ".grid-content-table input, .grid-content-table select");
    }

    //the grid puts the editor into the cell on the next render, which is delayed
    function openEditor(host, rowIndex, columnIndex) {
        t.fire(t.cell(host, rowIndex, columnIndex), "dblclick");
        return t.waitFor(function () { return input(host); });
    }

    function press(element, keyCode) {
        t.fire(element, "keydown", { keyCode: keyCode, which: keyCode });
    }

    [
        { editor: "Text", cssClass: "grid-text-editor", before: "abc", shown: "abc", typed: "x < y", after: "x < y" },
        { editor: "Integer", cssClass: "grid-integer-editor", before: 5, shown: "5", typed: "12.7px", after: 12 },
        { editor: "Float", cssClass: "grid-float-editor", before: 1.5, shown: "1.5", typed: "2.25", after: 2.25 }
    ].forEach(function (data) {
        QUnit.test(data.editor + " editor", async function (assert) {
            var test = create(data.editor, data.before), host = test.host;

            t.fire(t.cell(host, 0, 0), "click");
            assert.equal(input(host), null, "not opened by one click");

            var element = await openEditor(host, 0, 0);
            assert.equal(element.parentNode, t.cell(host, 0, 0), "opened in the cell by the double click");
            assert.equal(element.className, data.cssClass, "class name");
            assert.equal(element.type, "text", "type");
            assert.strictEqual(element.value, data.shown, "value");
            assert.equal(element.style.width, "120px", "width of the column");
            assert.equal(document.activeElement, element, "focus");
            assert.equal(element.selectionEnd - element.selectionStart, data.shown.length, "text is selected");
            assert.ok(t.cell(host, 0, 0).classList.contains("grid-cell-edit"), "cell is marked");
            assert.ok(test.plugin.isEditMode(), "edit mode");

            element.value = data.typed;
            press(element, ENTER);
            assert.strictEqual(value(test, 0), data.after, "Enter saves the value");
            assert.strictEqual(value(test, 1), data.before, "other row is not changed");
            assert.equal(input(host), null, "editor is removed");
            assert.equal(t.cell(host, 0, 0).classList.contains("grid-cell-edit"), false, "cell is not marked");
            assert.equal(test.plugin.isEditMode(), false, "edit mode is off");

            element = await openEditor(host, 1, 0);
            element.value = "99";
            press(element, ESCAPE);
            assert.strictEqual(value(test, 1), data.before, "Escape does not save the value");
            assert.equal(input(host), null, "editor is removed after Escape");

            test.grid.destroy();
        });
    });

    QUnit.test("Empty values", function (assert) {
        [undefined, null].forEach(function (empty) {
            ["Text", "Integer", "Float"].forEach(function (name) {
                var editor = SmallGrid.Cell.Editor.Create(name, { value: empty, column: { width: 100 } }, {});
                var place = t.createHost();
                editor.append(place);
                assert.strictEqual(place.children[0].value, "", name + " editor with " + empty);
                editor.focus();
                assert.strictEqual(place.children[0].value, name === "Text" ? "" : "0", name + " editor with " + empty + " after the focus");
                editor.setValue(empty);
                assert.strictEqual(place.children[0].value, name === "Text" ? "" : "0", name + " setValue " + empty);
                editor.destroy();
            });
        });
    });

    QUnit.test("Select editor", async function (assert) {
        var test = create("Select", { text: "Two", value: "2" }), host = test.host;
        test.plugin.onCellEdited.subscribe(function (data) {
            data.editor.setSource([{ text: "One", value: "1" }, { text: "Two", value: "2" }, { text: "Three", value: "3" }]);
        });

        var element = await openEditor(host, 0, 0);
        assert.equal(element.className, "grid-select-editor", "class name");
        assert.equal(element.options.length, 3, "options");
        assert.equal(element.value, "2", "current value is selected");
        assert.equal(document.activeElement, element, "focus");
        assert.deepEqual(test.plugin.getEditor().getValue(), { text: "Two", value: "2" }, "getValue");

        test.plugin.getEditor().setValue("1");
        assert.equal(element.value, "1", "setValue");
        test.plugin.getEditor().setValue(3);
        assert.equal(element.value, "3", "setValue with a number");

        press(element, ENTER);
        assert.deepEqual(value(test, 0), { text: "Three", value: "3" }, "Enter saves the text and the value");
        assert.equal(t.cell(host, 0, 0).textContent, "Three", "cell text");

        test.grid.destroy();
    });

    QUnit.test("Select editor without options", function (assert) {
        var editor = SmallGrid.Cell.Editor.Create("Select", { value: undefined, column: { width: 100 } }, {});
        assert.deepEqual(editor.getValue(), { text: "", value: null }, "getValue");
        editor.destroy();
    });

    QUnit.test("Checkbox editor", function (assert) {
        var test = create("Checkbox", false), host = test.host;
        t.fire(t.cell(host, 0, 0), "dblclick");
        assert.strictEqual(value(test, 0), true, "value is changed at once");
        assert.equal(test.plugin.isEditMode(), false, "edit mode is off");
        t.fire(t.cell(host, 0, 0), "dblclick");
        assert.strictEqual(value(test, 0), false, "value is changed back");
        test.grid.destroy();
    });

    QUnit.test("Editor methods", function (assert) {
        ["Text", "Integer", "Float"].forEach(function (name) {
            var editor = SmallGrid.Cell.Editor.Create(name, { value: "7", column: { width: 100 } }, {});
            var place = t.createHost();
            var changes = [], destroyed = 0;
            editor.onChange.subscribe(function (data) { changes.push(data.value); });
            editor.onDestroy.subscribe(function () { destroyed++; });

            assert.equal(editor.append(place), editor, name + " append returns the editor");
            assert.equal(place.children.length, 1, name + " append");

            editor.setValue("8");
            assert.equal(editor.getValue(), "8", name + " setValue");
            assert.deepEqual(changes, ["8"], name + " onChange");

            assert.equal(editor.remove(), editor, name + " remove returns the editor");
            assert.equal(place.children.length, 0, name + " remove");
            assert.equal(editor.getValue(), "8", name + " value is kept after the remove");

            editor.append(place);
            assert.equal(place.children[0].value, "8", name + " append after the remove");

            editor.destroy();
            assert.equal(place.children.length, 0, name + " destroy");
            assert.equal(destroyed, 1, name + " onDestroy");
        });
    });

    QUnit.test("Editor is kept when rows are rendered", async function (assert) {
        var test = create("Text", "abc"), host = test.host;
        var element = await openEditor(host, 0, 0);
        element.value = "typed";

        test.grid.getRowsModel().items.addItems([{ a: "new", b: "third" }]);
        assert.equal(t.columnTexts(host, 1).length, 3, "row is added");
        assert.equal(input(host), element, "the same element");
        assert.equal(element.parentNode, t.cell(host, 0, 0), "in the same cell");
        assert.equal(element.value, "typed", "typed value is kept");

        press(element, ENTER);
        assert.equal(value(test, 0), "typed", "value is saved");
        test.grid.destroy();
    });

    QUnit.test("Moves to the other cell", async function (assert) {
        var test = create("Text", "abc"), host = test.host;
        (await openEditor(host, 0, 0)).value = "saved";
        await openEditor(host, 1, 1);
        assert.equal(value(test, 0), "saved", "first value is saved");
        assert.equal(t.findAll(host, ".grid-content-table input").length, 1, "one editor");
        assert.equal(input(host).value, "second", "editor of the other cell");
        test.grid.destroy();
        assert.equal(host.innerHTML, "", "destroy removes the open editor");
    });

    QUnit.test("Opens by one click", async function (assert) {
        var test = create("Text", "abc", { enabled: true, editOnClick: true, autoFocus: true });
        t.fire(t.cell(test.host, 0, 0), "click");
        assert.ok(await t.waitFor(function () { return input(test.host); }), "opened");
        test.grid.destroy();
    });

    ["Text", "Select"].forEach(function (editor) {
        QUnit.test("Click inside of the " + editor + " editor does not redraw it", async function (assert) {
            var host = t.createHost();
            var grid = t.createGrid(host, [{ a: "one" }, { a: "two" }], [{ name: "A", field: "a", width: 120, editor: editor }], {
                CellEdit: { enabled: true, editOnClick: false, autoFocus: true },
                RowSelection: { enabled: true, multipleRowSelection: true }
            });
            var selection = grid.getPlugin("RowSelection");
            var firstRowId = grid.getRowsModel().getRowIdByIndex(0);

            t.fire(t.cell(host, 0, 0), "click");
            var element = await openEditor(host, 0, 0);
            var renders = 0;
            grid.getView().onBeforeRowsRendered.subscribe(function () { renders++; });

            t.fire(element, "click");
            t.fire(element, "click", { ctrlKey: true });
            await new Promise(function (resolve) { setTimeout(resolve, 400); });
            assert.equal(renders, 0, "no renders");
            assert.equal(document.activeElement, element, "focus is kept");
            assert.deepEqual(selection.getSelectedRowsIds(), [firstRowId], "selection is not changed");

            t.fire(t.cell(host, 1, 0), "click");
            assert.deepEqual(selection.getSelectedRowsIds(), [grid.getRowsModel().getRowIdByIndex(1)], "another row is selected as before");
            grid.destroy();
        });
    });
})();
