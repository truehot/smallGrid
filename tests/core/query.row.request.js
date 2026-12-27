QUnit.module("SmallGrid.Query");
QUnit.test("Row.Request", function (assert) {

    var items = [];
    for (var i = 1; i <= 60; i++) {
        var item = {};
        for (var ii = 1; ii < 6; ii++) {
            item["property" + ii] = i + '' + ii;
        }
        items.push(item);
    }

    var filter1 = new SmallGrid.Query.Filter('property1').contains("6");
    var sorter = new SmallGrid.Query.Sorter('property1', 1, "Default");
    var settings = SmallGrid.Settings.Create();
    var rowsModel = new SmallGrid.Row.Create(items, settings);
    var rowsRequest = new SmallGrid.Query.Row.Create(rowsModel);

    assert.ok(rowsRequest.getRowsTotal(2, []).height === 1320, "getRowsTotal");
    assert.deepEqual(rowsRequest.getRowsTotal(20, []), { count: 60, height: 2400 }, "getRowsTotal");
    assert.deepEqual(rowsRequest.getRowsTotal(20, [filter1]), { count: 7, height: 280 }, "getRowsTotal (filtered)");
    assert.deepEqual(rowsRequest.getRowsTotal(20, [filter1]), { count: 7, height: 280 }, "getRowsTotal (filtered)");
    assert.equal(rowsRequest.getRowsInRange(1, 5, 2, [], [])[0].item.property1, 11, "getRowsInRange");
    assert.equal(rowsRequest.getRowsInRange(1, 5, 2, [sorter], [filter1])[0].item.property1, 61, "getRowsInRange (sorted and filtered)");
    assert.equal(rowsRequest.getRowsInRange(2000, 500, 20, [], [])[0].item.property1, 371, "getRowsInRange");

    function filteredCount() {
        return rowsRequest.getRowsTotal(20, Array.prototype.slice.call(arguments)).count;
    }

    function query() {
        return new SmallGrid.Query.Filter('property1');
    }

    assert.equal(filteredCount(query().startswith("1").and().endswith("21")), 1, "and");
    assert.equal(filteredCount(query().eq("61").or().eq("71")), 2, "or");
    assert.equal(filteredCount(query().eq("61").or().eq("71"), query().contains("7")), 1, "or inside of the one filter only");

    rowsRequest.getRowsCallback(function (item) { item.item.property1 = 10000; }, [filter1]);
    assert.equal(rowsModel.getRows()[5].item.property1, 10000, "getRowsCallback");
});

(function () {
    "use strict";

    function filtered(values, filters) {
        var rowsModel = SmallGrid.Row.Create(values.map(function (value) {
            return { a: value };
        }), SmallGrid.Settings.Create());
        var result = [];
        SmallGrid.Query.Row.Create(rowsModel).getRowsCallback(function (row) {
            result.push(row.item.a);
        }, [].concat(filters));
        return result;
    }

    function query(field) {
        return new SmallGrid.Query.Filter(field || "a");
    }

    QUnit.test("Row.Request: special characters in a filter", function (assert) {
        var values = ["back\\slash", "it's", "a\"b", "line\nbreak", "plain"];
        ["\\", "'", "\"", "\n", "\\'"].forEach(function (value, index) {
            assert.deepEqual(filtered(values, query().contains(value)), index < 4 ? [values[index]] : [], "contains " + JSON.stringify(value));
        });
        assert.deepEqual(filtered(values, query().eq("back\\slash")), ["back\\slash"], "eq");
    });

    QUnit.test("Row.Request: a filter is not executed as code", function (assert) {
        window.filterWasExecuted = false;
        assert.deepEqual(filtered(["x"], query().contains("\\')!==-1)||(window.filterWasExecuted=true))//")), [], "value");
        assert.deepEqual(filtered(["x"], query("a']+(window.filterWasExecuted=true)+item.item['a").contains("zzz")), [], "field");
        assert.equal(window.filterWasExecuted, false, "nothing is executed");
        delete window.filterWasExecuted;
    });

    QUnit.test("Row.Request: numbers and other types", function (assert) {
        var numbers = [0, 1, 10, 21, "1"];
        assert.deepEqual(filtered(numbers, query().eq(1)), [1, "1"], "eq");
        assert.deepEqual(filtered(numbers, query().eq("1")), [1, "1"], "eq with a string");
        assert.deepEqual(filtered(numbers, query().neq(1)), [0, 10, 21], "neq");
        assert.deepEqual(filtered(numbers, query().contains(1)), [1, 10, 21, "1"], "contains");
        assert.deepEqual(filtered(numbers, query().doesnotcontain(1)), [0], "doesnotcontain");
        assert.deepEqual(filtered(numbers, query().startswith(1)), [1, 10, "1"], "startswith");
        assert.deepEqual(filtered(numbers, query().endswith(1)), [1, 21, "1"], "endswith");
        assert.deepEqual(filtered(numbers, query().add("eq", 0)), [0], "add with zero");
        assert.deepEqual(filtered([true, false], query().eq(true)), [true], "boolean");
        assert.deepEqual(filtered([null, undefined, "text"], query().endswith("xt")), ["text"], "rows without a value");
    });

    QUnit.test("Row.Request: order of conditions", function (assert) {
        var values = ["a", "ab", "b", "c"];
        assert.deepEqual(filtered(values, query().eq("c").or().contains("a").and().contains("b")), ["ab", "c"], "and goes before or");
        assert.deepEqual(filtered(values, query().contains("a").contains("b")), ["ab"], "conditions without an operator are joined by and");
        assert.deepEqual(filtered(values, query().contains("a").or()), ["a", "ab"], "extra operator is ignored");
        assert.deepEqual(filtered(values, [query(), query().eq("b")]), ["b"], "empty filter is ignored");
        assert.deepEqual(filtered(values, query()), values, "only an empty filter");
    });
})();
