QUnit.module("SmallGrid.View");
QUnit.test("Window", function (assert) {

    var div = TestHelpers.append(document.getElementById("qunit-fixture"), '<div style="width:50;height:50px;"></div>');
    var target = TestHelpers.append(div, '<div style="width:100px;height:100px;"></div>');
    var content = document.createElement("div");
    content.textContent = "Content";
    var opts1 = { id: 'test1' };
    var opts2 = { id: 'test2', opts: { visiblity: "hidden" } };
    var opts3 = { id: 'test3', opts: { visiblity: "hidden" }, container: content };

    var grid = new SmallGrid.Grid.Create(div, [], [], {}, false);
    var settings = grid.getSettings();
    settings.plugins = { };
    grid.init();
    var windowManager = grid.getWindowManager();

    assert.ok(windowManager.createWindow(opts1.id).isWindow(opts1.id), "isWindow");
    assert.ok(windowManager.createWindow(opts2.id, {}, opts2.opts).isWindow(opts2.id), "isWindow");
    assert.ok(windowManager.createWindow(opts3.id, opts3.container, opts3.opts).isWindow(opts3.id), "isWindow");
    assert.ok(windowManager.isWindow("test") === false, "isWindow");

    assert.ok(div.querySelector('.grid-window-' + opts1.id) !== null, "createWindow");
    assert.ok(div.querySelector('.grid-window-' + opts2.id) !== null, "createWindow");
    assert.ok(div.querySelector('.grid-window-' + opts3.id) !== null, "createWindow");

    var getW1 = windowManager.getWindow(opts1.id);
    var getW2 = windowManager.getWindow(opts2.id);
    var getW3 = windowManager.getWindow(opts3.id);

    assert.ok(getW1.id === opts1.id, "getWindow");
    assert.ok(getW2.id === opts2.id && getW2.opts === opts2.opts, "getWindow");
    assert.ok(getW3.id === opts3.id && getW3.opts === opts3.opts && getW3.container.classList.contains('grid-window') && getW3.container.firstChild === content, "getWindow");

    assert.ok(windowManager.hideWindow(opts1.id).isVisible(opts1.id) === false, "hideWindow");
    assert.ok(windowManager.hideWindow(opts2.id).isVisible(opts2.id) === false, "hideWindow");

    assert.ok(windowManager.showWindow(opts2.id).isVisible(opts2.id) === true, "showWindow");
    assert.ok(windowManager.showWindow(opts3.id).isVisible(opts3.id) === true, "showWindow");

    assert.ok(windowManager.showWindowNearPosition(opts1.id, { x: 10, y: 10 }).isVisible(opts2.id) === true, "showWindowNearPosition");

    var offset1 = TestHelpers.position(div.querySelector('.grid-window-' + opts1.id));
    assert.ok(offset1.top === 10 && offset1.left === -990, "showWindowNearPosition");

    assert.ok(windowManager.showWindowNearTarget(opts2.id, target).isVisible(opts3.id) === true, "showWindowNearTarget");
    var offset2 = TestHelpers.position(div.querySelector('.grid-window-' + opts2.id));
    assert.ok(offset2.top === 100 && offset2.left === 0, "showWindowNearTarget");

    assert.ok(windowManager.removeWindow(opts1.id).isWindow(opts1.id) === false, "removeWindow");
    assert.ok(windowManager.removeWindow(opts2.id).isWindow(opts2.id) === false, "removeWindow");
    assert.ok(windowManager.isWindow(opts3.id) === true, "removeWindow");

    grid.destroy();
});



(function () {
    "use strict";
    var t = TestHelpers;

    function create() {
        var host = t.createHost();
        var grid = t.createGrid(host, [{ a: 1 }], [{ name: "A", field: "a", width: 100 }]);
        return { host: host, grid: grid, windows: grid.getWindowManager() };
    }

    function createOnPage(left, top, width, height) {
        var host = document.createElement("div");
        host.style.cssText = "position:absolute; left:" + left + "px; top:" + top + "px; width:" + width + "px; height:" + height + "px;";
        document.body.appendChild(host);
        return { host: host, grid: t.createGrid(host, [{ a: 1 }], [{ name: "A", field: "a", width: 100 }]) };
    }

    t.gridModule("SmallGrid.View.Window.Manager");

    QUnit.test("Position on a scrolled page", function (assert) {
        var page = createOnPage(100, 2500, 500, 300);
        window.scrollTo(0, 2000);
        var manager = page.grid.getWindowManager();
        manager.createWindow("scrolled");

        assert.ok(window.pageYOffset > 0, "page is scrolled");
        manager.showWindowNearPosition("scrolled", { x: 200, y: 2600 });
        assert.deepEqual(t.position(manager.getWindow("scrolled").container), { left: 200, top: 2600 }, "position relative to the document");

        page.grid.destroy();
        window.scrollTo(0, 0);
        document.body.removeChild(page.host);
    });

    QUnit.test("Position near the right side", function (assert) {
        var page = createOnPage(100, 0, 300, 300);
        var manager = page.grid.getWindowManager();
        var content = document.createElement("div");
        content.style.cssText = "width:200px; height:50px;";
        manager.createWindow("right", content);

        manager.showWindowNearPosition("right", { x: 350, y: 20 });
        var menu = t.position(manager.getWindow("right").container);
        assert.deepEqual([menu.left, menu.top], [150, 20], "menu ends at the point");

        manager.showWindowNearPosition("right", { x: 150, y: 20 });
        assert.equal(t.position(manager.getWindow("right").container).left, 150, "menu stays at the point when the container has no room on the left");

        page.grid.destroy();
        document.body.removeChild(page.host);
    });

    QUnit.test("Element as the content and as the target", function (assert) {
        var test = create();
        var content = document.createElement("div");
        content.textContent = "Content";
        var target = document.createElement("div");
        target.style.cssText = "position:absolute; left:60px; top:40px; width:50px; height:20px;";
        test.host.appendChild(target);

        test.windows.createWindow("element", content);
        assert.equal(test.windows.getWindow("element").container.firstChild, content, "content is in the window");

        test.windows.showWindowNearTarget("element", target);
        assert.ok(test.windows.isVisible("element"), "shown near the element");
        var menu = t.position(test.windows.getWindow("element").container), place = t.position(target);
        assert.deepEqual([menu.left - place.left, menu.top - place.top], [0, 20], "under the element");

        test.windows.showWindowNearTarget("element", { 0: target, length: 1 });
        assert.deepEqual(t.position(test.windows.getWindow("element").container), menu, "the same place for a list with one element, like a jQuery object");

        var listed = document.createElement("div");
        test.windows.createWindow("list", { 0: listed, length: 1 });
        assert.equal(test.windows.getWindow("list").container.firstChild, listed, "content from a list with one element");

        test.grid.destroy();
    });

    QUnit.module("SmallGrid.View.Window.WithoutStyles");

    QUnit.test("Shown without the grid styles", function (assert) {
        var test = create();
        test.windows.createWindow("plain");
        var element = test.windows.getWindow("plain").container;

        assert.notOk(t.isShown(element), "hidden after the creation");
        test.windows.showWindow("plain");
        assert.ok(t.isShown(element), "shown");
        assert.equal(element.style.display, "block", "the default display of a div");
        test.windows.hideWindow("plain");
        assert.notOk(t.isShown(element), "hidden again");
        test.grid.destroy();
    });
})();
