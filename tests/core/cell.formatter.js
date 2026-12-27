QUnit.module("SmallGrid.Cell");
QUnit.test("Formatter", function (assert) {

    var settings = SmallGrid.Settings.Create({});

    settings.formatter.integerFormatter.decimals = 2;
    settings.formatter.floatFormatter.decimals = 2;

    assert.equal(SmallGrid.Cell.Formatter.Default("<div>test</div>", {}, {}, settings), "&lt;div&gt;test&lt;/div&gt;", "Default");
    assert.equal(SmallGrid.Cell.Formatter.Text(undefined, {}, {}, settings), "", "Text");

    assert.equal(SmallGrid.Cell.Formatter.Checkbox(true, {}, {}, settings),"<i class='grid-icon grid-icon-checkbox-checked'></i>", "Checkbox");
    assert.equal(SmallGrid.Cell.Formatter.Checkbox(false, {}, {}, settings),"<i class='grid-icon grid-icon-checkbox'></i>", "Checkbox");

    assert.ok(SmallGrid.Cell.Formatter.Float(6.666, {}, {}, settings) === "6.67", "Float");
    assert.ok(SmallGrid.Cell.Formatter.Float(1000.66, {}, {}, settings) === "1,000.66", "Float");

    assert.ok(SmallGrid.Cell.Formatter.Integer(123.55, {}, {}, settings) === "123.00", "Integer");
    assert.ok(SmallGrid.Cell.Formatter.Integer(100000, {}, {}, settings) === "100,000.00", "Integer");

    assert.ok(SmallGrid.Cell.Formatter.None(null, {}, {}, settings) === "", "None");
    assert.ok(SmallGrid.Cell.Formatter.None("test12356$", {}, {}, settings) === "test12356$", "None");

    assert.ok(SmallGrid.Cell.Formatter.Radio(true, {}, {}, settings) === "<i class='grid-icon grid-icon-radio-checked'></i>", "Radio");
    assert.ok(SmallGrid.Cell.Formatter.Radio(false, {}, {}, settings) === "<i class='grid-icon grid-icon-radio'></i>", "Radio");

    if (typeof Intl !== 'undefined') {

        settings.formatter.moneyFormatter = {
            locales: 'en-US',
            options: {
                currency: 'USD',
                style: 'currency'
            }
        };
        assert.equal(SmallGrid.Cell.Formatter.Money("12345.12345", {}, {}, settings), "$12,345.12", "Money");
        assert.equal(SmallGrid.Cell.Formatter.Money(-123, {}, {}, settings), "-$123.00", "Money");

        settings.formatter.dateFormatter = {
            locales: 'en-US',
            options: {}
        };
        assert.equal(SmallGrid.Cell.Formatter.Date("Wed, 09 Aug 1995 00:00:00", {}, {}, settings), "8/9/1995", "Date");
        assert.equal(SmallGrid.Cell.Formatter.Date("2015-01-17T16:42:24.598Z", {}, {}, settings), "1/17/2015", "Date");

        assert.equal(SmallGrid.Cell.Formatter.Select("123", {}, {}, settings), "123", "Select");
        assert.equal(SmallGrid.Cell.Formatter.Select("567", {}, {}, settings), "567", "Select");

        assert.equal(SmallGrid.Cell.Formatter.Text("123", {}, {}, settings), "123", "Text");
        assert.equal(SmallGrid.Cell.Formatter.Text("567", {}, {}, settings), "567", "Text");
    }
});

QUnit.test("Formatter: date options", function (assert) {
    var value = "2015-01-17T22:42:24.000Z";

    function format(options) {
        var settings = SmallGrid.Settings.Create({ formatter: { dateFormatter: { locales: "en-GB", options: options } } });
        return SmallGrid.Cell.Formatter.Date(value, {}, {}, settings);
    }

    assert.equal(format({ timeZone: "UTC" }), "17/01/2015", "default format");
    assert.equal(format({ timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }), "17 January 2015", "long month");
    assert.equal(format({ timeZone: "Asia/Tokyo" }), "18/01/2015", "time zone");
    assert.equal(format({ timeZone: "UTC", hour: "2-digit", minute: "2-digit" }), "22:42", "time");
    assert.equal(SmallGrid.Cell.Formatter.Date(new Date(value), {}, {}, SmallGrid.Settings.Create({ formatter: { dateFormatter: { options: { timeZone: "UTC", year: "numeric" } } } })), "2015", "Date object and the default locale");
    assert.equal(SmallGrid.Cell.Formatter.Date("<b>", {}, {}, SmallGrid.Settings.Create()), "&lt;b&gt;", "not a date");
    [null, undefined, ""].forEach(function (empty) {
        assert.equal(SmallGrid.Cell.Formatter.Date(empty, {}, {}, SmallGrid.Settings.Create()), "", "empty value " + empty);
    });
});

(function () {
    "use strict";
    var t = TestHelpers;
    var html = "<img class='injected' src='data:,'>";

    t.gridModule("SmallGrid.Html");

    QUnit.test("Select formatter shows the data as text", function (assert) {
        var format = SmallGrid.Cell.Formatter.Select, settings = SmallGrid.Settings.Create();
        assert.equal(format({ text: "<b>a</b> & b", value: 1 }, {}, {}, settings), "&lt;b&gt;a&lt;/b&gt; &amp; b", "object");
        assert.equal(format("<b>", {}, {}, settings), "&lt;b&gt;", "string");
        assert.equal(format(0, {}, {}, settings), "0", "number");
        assert.equal(format(null, {}, {}, settings), "", "null");
        assert.equal(format({ value: 1 }, {}, {}, settings), "", "object without a text");
    });

    QUnit.test("Built-in formatters do not create elements from the data", function (assert) {
        ["Checkbox", "Date", "Default", "Float", "Integer", "Money", "None", "Radio", "Select", "Text"].forEach(function (name) {
            var host = t.createHost();
            var grid = t.createGrid(host, [{ a: html }, { a: { text: html, value: html } }], [{ name: html, field: "a", width: 100, formatter: name }]);
            assert.equal(t.findAll(host, ".injected").length, 0, name);
            grid.destroy();
        });
    });

    QUnit.test("Select editor shows the data as text", function (assert) {
        var host = t.createHost();
        var value = "\"><i class='injected'></i>";
        var editor = SmallGrid.Cell.Editor.Create("Select", { value: { text: html, value: value } }, SmallGrid.Settings.Create());
        editor.append(host);
        editor.setSource([{ text: "first", value: 1 }, { text: html, value: value }]);
        assert.equal(t.findAll(host, "option").length, 2, "options");
        assert.equal(t.findAll(host, ".injected").length, 0, "no elements from the data");
        assert.deepEqual(editor.getValue(), { text: html, value: value }, "the value is not changed");
        editor.destroy();
    });

    QUnit.test("Custom formatter returns html", function (assert) {
        SmallGrid.Cell.Formatter.TestTemplate = function (value, column, row) {
            return "<a class='template' title='" + column.field + "'>" + SmallGrid.Utils.escapeHtml(value) + " " + row.item.b + "</a>";
        };
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: "<x>", b: 2 }], [{ name: "A", field: "a", width: 100, formatter: "TestTemplate" }]);
        var link = t.find(t.cell(host, 0, 0), "a.template");
        assert.equal(link && link.textContent, "<x> 2", "element with the escaped value");
        assert.equal(link && link.title, "a", "attribute");
        grid.destroy();
        delete SmallGrid.Cell.Formatter.TestTemplate;
    });

    QUnit.test("Column without a formatter shows html", function (assert) {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: "<b class='raw'>x</b>" }], [{ name: "<b class='raw'>A</b>", field: "a", width: 100, formatter: "", headerFormatter: "" }], { ColumnPickerMenu: { enabled: true } });
        t.fire(t.headerCell(host, 0), "contextmenu");
        assert.ok(t.find(t.cell(host, 0, 0), ".raw"), "cell");
        assert.ok(t.find(t.headerCell(host, 0), ".raw"), "header");
        assert.ok(t.find(host, ".grid-columnpicker-menu .raw"), "column menu, the same as the header");
        grid.destroy();
    });
})();

(function () {
    "use strict";
    var t = TestHelpers;

    t.gridModule("SmallGrid.Icons");

    QUnit.test("Icons have a size and do not stretch the row", function (assert) {
        ["Checkbox", "Radio"].forEach(function (name) {
            var host = t.createHost();
            var grid = t.createGrid(host, [{ a: true }, { a: false }], [{ name: "A", field: "a", width: 100, formatter: name }]);
            var settings = grid.getSettings();
            t.findAll(host, ".grid-content-table .grid-icon").forEach(function (icon, index) {
                assert.deepEqual([icon.offsetWidth, icon.offsetHeight], [12, 12], name + " " + index);
            });
            assert.equal(t.cell(host, 0, 0).offsetHeight, 20 + settings.cellOuterSize.height, name + ": height of the row");
            grid.destroy();
        });
    });
})();
