QUnit.module("SmallGrid.Handler");
QUnit.test("Container", function (assert) {
    var host = TestHelpers.createHost("display:none; width:100px; height:100px;");
    var sizes = [];
    var handler = SmallGrid.Handler.Container.Create(host, {
        "handleResize": function () {
            sizes.push(host.offsetWidth);
        }
    });

    function changed(width) {
        return TestHelpers.waitFor(function () {
            return sizes[sizes.length - 1] === width;
        });
    }

    function pause() {
        return new Promise(function (resolve) {
            setTimeout(resolve, 100);
        });
    }

    host.style.display = "block";
    return changed(100).then(function () {
        assert.ok(true, "shown");
        host.style.width = "200px";
        return changed(200);
    }).then(function () {
        assert.ok(true, "resized");
        handler.destroy();
        sizes = [];
        host.style.width = "300px";
        return pause();
    }).then(function () {
        assert.deepEqual(sizes, [], "nothing after the destroy");
    });
});
