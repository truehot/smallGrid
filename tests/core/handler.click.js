QUnit.module("SmallGrid.Handler");
QUnit.test("Click", function (assert) {

    var done1 = assert.async();
    var done2 = assert.async();
    var done3 = assert.async();
    var done4 = assert.async();

    var wrapper = TestHelpers.append(document.getElementById("qunit-fixture"), '<div style="overflow: scroll;width:500px; height:500px; position:absolute; left:-1000px; top:-1000px;"></div>');
    var r1 = TestHelpers.append(wrapper, '<div style="width:100px; height:100px" class="row"></div>');
    var r1el1 = TestHelpers.append(r1, '<div style="width:100px; height:100px">cell1</div>');
    var r1el2 = TestHelpers.append(r1, '<div style="width:100px; height:100px">cell2</div>');
    var r1el3 = TestHelpers.append(r1, '<div style="width:100px; height:100px">cell3</div>');

    var r2 = TestHelpers.append(wrapper, '<div style="width:100px; height:100px"  class="row"></div>');
    var r2el1 = TestHelpers.append(r2, '<div style="width:100px; height:100px">cell1</div>');
    var r2el2 = TestHelpers.append(r2, '<div style="width:100px; height:100px">cell2</div>');
    var r2el3 = TestHelpers.append(r2, '<div style="width:100px; height:100px">cell3</div>');

    var r3 = TestHelpers.append(wrapper, '<div style="width:100px; height:100px"  class="row"></div>');
    var r3el1 = TestHelpers.append(r3, '<div style="width:100px; height:100px">cell1</div>');
    var r3el2 = TestHelpers.append(r3, '<div style="width:100px; height:100px">cell2</div>');
    var r3el3 = TestHelpers.append(r3, '<div style="width:100px; height:100px">cell3</div>');


    var handleCellClickExecuted = false;
    var handleCellContextMenuExecuted = false;
    var handleCellDblClickExecuted = false;
    var handleCellKeyDownExecuted = false;

    var handler = SmallGrid.Handler.Click.Create(wrapper, {
        "rowIdentifier": ".row",
        "cellIdentifier": "DIV",
        "handleClick": handleCellClick,
        "handleDblClick": handleCellDblClick,
        "handleContextMenu": handleCellContextMenu,
        "handleKeyDown": handleCellKeyDown
    });

    TestHelpers.fire(r3el2, 'click');
    TestHelpers.fire(r1el3, 'dblclick');
    TestHelpers.fire(r2el3, 'keydown');
    TestHelpers.fire(r2el1, 'contextmenu');

    setTimeout(function () {
        assert.equal(handleCellClickExecuted, true, "handleCellClickExecuted");
        done1();
    });

    setTimeout(function () {
        assert.equal(handleCellDblClickExecuted, true, "handleCellDblClickExecuted");
        done2();
    });

    setTimeout(function () {
        assert.equal(handleCellKeyDownExecuted, true, "handleCellKeyDownExecuted");
        done3();
    });

    setTimeout(function () {
        assert.equal(handleCellContextMenuExecuted, true, "handleCellContextMenuExecuted");
        done4();
    });


    function handleCellClick(e) {
        assert.ok(e.rowIndex === 2 && e.cellIndex === 1, "handleCellClick");
        handleCellClickExecuted = true;
    }

    function handleCellDblClick(e) {
        assert.ok(e.rowIndex === 0 && e.cellIndex === 2, "handleCellDblClick");
        handleCellDblClickExecuted = true;
    }

    function handleCellKeyDown(e) {
        assert.ok(e.rowIndex === 1 && e.cellIndex === 2, "handleCellKeyDown");
        handleCellKeyDownExecuted = true;
    }

    function handleCellContextMenu(e) {
        assert.ok(e.rowIndex === 1 && e.cellIndex === 0, "handleCellContextMenu");
        handleCellContextMenuExecuted = true;
    }


    handler.destroy();
});



