QUnit.module("SmallGrid.Handler");
QUnit.test("Resize", function (assert) {

    var done1 = assert.async();
    var done2 = assert.async();
    var done3 = assert.async();

    var handleResizeExecuted = false;
    var handleResizeStartExecuted = false;
    var handleResizeStopExecuted = false;

    var wrapper = TestHelpers.append(document.getElementById("qunit-fixture"), '<div style="overflow: scroll;width:500px; height:500px; position:absolute; left:-1000px; top:-1000px;"></div>');

    var el1 = TestHelpers.append(wrapper, '<div style="width:100px; height:100px">element1</div>');
    var hd1 = TestHelpers.append(el1, '<span class="resize-handler" ></span>');
    var el2 = TestHelpers.append(wrapper, '<div style="width:100px; height:100px">element2</div>');
    var hd2 = TestHelpers.append(el2, '<span class="resize-handler" ></span>');
    var el3 = TestHelpers.append(wrapper, '<div style="width:100px; height:100px">element3</div>');
    var hd3 = TestHelpers.append(el3, '<span class="resize-handler" ></span>');

    var handler = SmallGrid.Handler.Resize.Create(wrapper, {
        "cellIdentifier": "DIV",
        "handleResize": handleResize,
        "handleResizeStart": handleResizeStart,
        "handleResizeStop": handleResizeStop,
        "handlerIdentifier": ".resize-handler"
    });

    TestHelpers.fire(hd2, "mousedown");

    TestHelpers.fireAt(document.body, "mousemove", 1000, 1000);

    TestHelpers.fire(hd2, "mouseup");

    setTimeout(function () {
        assert.equal(handleResizeExecuted, true, "handleResizeExecuted");
        done1();
    });

    setTimeout(function () {
        assert.equal(handleResizeStartExecuted, true, "handleResizeStartExecuted");
        done2();
    });

    setTimeout(function () {
        assert.equal(handleResizeStopExecuted, true, "handleResizeStopExecuted");
        done3();
    });

    function handleResize(e) {
        assert.equal(e.cellIndex, 1, "Resize");
        assert.equal(e.width, 12000, "Resize width");
        handleResizeExecuted = true;
    }

    function handleResizeStart(e) {
        assert.equal(e.cellIndex, 1, "ResizeStart");
        handleResizeStartExecuted = true;
    }

    function handleResizeStop(e) {
        assert.equal(e.cellIndex, 1, "ResizeStop");
        handleResizeStopExecuted = true;
    }

    handler.destroy();
});


