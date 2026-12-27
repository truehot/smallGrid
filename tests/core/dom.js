(function () {
    "use strict";
    var t = TestHelpers, dom = SmallGrid.Dom;

    QUnit.module("SmallGrid.Dom");

    QUnit.test("extend", function (assert) {
        var target = { a: 1, b: 2 };
        assert.strictEqual(dom.extend(target, null, undefined, { a: undefined, b: null, c: 3 }), target, "returns the target");
        assert.deepEqual(target, { a: 1, b: null, c: 3 }, "undefined is skipped, null is copied");

        var nested = { list: [1] };
        assert.strictEqual(dom.extend({}, { nested: nested }).nested, nested, "nested objects are not copied by default");
    });

    QUnit.test("extend, deep", function (assert) {
        function Custom() { this.a = 1; }
        var source = { obj: { b: 2, skip: undefined }, list: [{ x: 1 }], custom: new Custom(), element: document.body, date: new Date(0), func: function () { } };
        var result = dom.extend(true, { obj: { a: 1, skip: 5 }, list: [{ y: 2 }, 7], custom: { b: 1 } }, source);

        assert.deepEqual(result.obj, { a: 1, b: 2, skip: 5 }, "objects are merged");
        assert.deepEqual(result.list, [{ x: 1, y: 2 }, 7], "arrays are merged by index");
        assert.deepEqual(source.list, [{ x: 1 }], "source is not changed");
        assert.notEqual(dom.extend(true, {}, source).list[0], source.list[0], "nested objects are copies");
        ["custom", "element", "date", "func"].forEach(function (name) {
            assert.strictEqual(result[name], source[name], name + " is copied by reference");
        });

        dom.extend(true, {}, JSON.parse('{ "__proto__": { "polluted": true } }'));
        assert.strictEqual({}.polluted, undefined, "prototype of other objects is not changed");
    });

    QUnit.test("toElement", function (assert) {
        var host = t.createHost();
        host.innerHTML = "<form class='test-form'><input><input></form><b class='test-two'></b><b class='test-two'></b>";
        var form = host.firstChild;

        assert.equal(dom.toElement(form), form, "element with a length");
        assert.equal(dom.toElement(".test-form"), form, "selector");
        assert.equal(dom.toElement([form]), form, "list with one element");
        [undefined, null, [], ".test-missing"].forEach(function (value) {
            assert.throws(function () { dom.toElement(value); }, /not defined or does not exist/, "nothing is found: " + value);
        });
        assert.throws(function () { dom.toElement(".test-two"); }, /only 1 container/, "two elements");
    });

    QUnit.test("index and remove", function (assert) {
        var host = t.createHost();
        host.innerHTML = "text<i></i><!-- comment -->text<b></b>";
        var last = t.find(host, "b");
        assert.equal(dom.index(last), 1, "only elements are counted");
        dom.remove(last);
        assert.equal(last.parentNode, null, "remove");
        dom.remove(last);
        assert.equal(dom.index(last), 0, "remove of the removed element is ignored");
    });

    QUnit.test("setStyles and setValue", function (assert) {
        var element = document.createElement("input");
        dom.setStyles(element, { width: 10.5, height: -17, left: -5, overflow: "auto" });
        dom.setStyles(element, { width: undefined, height: null, left: NaN });
        assert.deepEqual(
            [element.style.width, element.style.height, element.style.left, element.style.overflow],
            ["10.5px", "0px", "-5px", "auto"],
            "pixels, negative size is 0, empty values are skipped"
        );

        [[undefined, ""], [null, ""], [0, "0"], [false, "false"], ["a", "a"]].forEach(function (pair) {
            dom.setValue(element, pair[0]);
            assert.strictEqual(element.value, pair[1], "setValue " + pair[0]);
        });
    });

    QUnit.test("offset", function (assert) {
        var host = t.createHost("position:absolute; left:4000px; top:3000px; width:10px; height:10px;");
        document.body.appendChild(host);
        window.scrollTo(300, 500);
        assert.ok(window.pageXOffset > 0 && window.pageYOffset > 0, "page is scrolled");
        assert.deepEqual(dom.offset(host), { top: 3000, left: 4000 }, "relative to the document");
        window.scrollTo(0, 0);
        dom.remove(host);
        assert.deepEqual(dom.offset(host), { top: 0, left: 0 }, "element outside of the document");
    });

    QUnit.test("Sizes", function (assert) {
        function check(css, parentCss, expected, message) {
            var host = t.createHost();
            host.style.cssText += parentCss;
            host.innerHTML = "<div style='padding:1px 2px 3px 4px; border:5px solid; " + css + "'></div>";
            var el = host.firstChild, before = el.style.cssText;
            assert.deepEqual([dom.contentWidth(el), dom.contentHeight(el), dom.outerWidth(el), dom.outerHeight(el)], expected, message);
            assert.equal(el.style.cssText, before, message + ", styles are restored");
        }

        var content = "width:100px; height:50px; box-sizing:content-box;", border = "width:100px; height:50px; box-sizing:border-box;";
        check(content, "", [100, 50, 116, 64], "content-box");
        check(border, "", [84, 36, 100, 50], "border-box");
        check(content + "display:none;", "", [100, 50, 116, 64], "hidden content-box");
        check(border + "display:none;", "", [84, 36, 100, 50], "hidden border-box");
        check(content, "display:none;", [100, 50, 116, 64], "content-box in a hidden parent");
        check(border, "display:none;", [84, 36, 100, 50], "border-box in a hidden parent");
        check("width:333.33px; height:50.4px; box-sizing:content-box;", "", [333, 50, 349, 64], "whole numbers");

        var detached = document.createElement("div");
        detached.style.cssText = "width:120px; height:30px;";
        assert.deepEqual([dom.contentWidth(detached), dom.contentHeight(detached)], [120, 30], "element outside of the document");
    });

    QUnit.test("create and empty", function (assert) {
        var withClass = dom.create("div", "first second");
        assert.equal(withClass.tagName, "DIV", "tag");
        assert.equal(withClass.className, "first second", "classes");
        assert.equal(dom.create("span").className, "", "without a class");

        var host = t.createHost();
        host.appendChild(withClass);
        withClass.innerHTML = "<b>text</b> tail";
        dom.empty(withClass);
        assert.equal(withClass.innerHTML, "", "empty");
        assert.equal(withClass.childNodes.length, 0, "no child nodes");
    });

    QUnit.test("toggleClass", function (assert) {
        var element = document.createElement("div");
        element.className = "own";

        dom.toggleClass(element, "first second", true);
        assert.equal(element.className, "own first second", "several classes are added");
        dom.toggleClass(element, "first second", true);
        assert.equal(element.className, "own first second", "adding twice is ignored");
        dom.toggleClass(element, "first missing", false);
        assert.equal(element.className, "own second", "missing class is ignored");

        dom.toggleClass(element, "", true);
        dom.toggleClass(element, "", false);
        dom.toggleClass(element, undefined, true);
        assert.equal(element.className, "own second", "empty value changes nothing");
    });

    QUnit.test("hide and show", function (assert) {
        var host = t.createHost();
        var element = dom.create("div");
        host.appendChild(element);

        dom.show(element);
        assert.equal(element.style.display, "", "a visible element is not changed");
        dom.hide(element);
        assert.equal(element.style.display, "none", "hide");
        assert.equal(element.offsetWidth, 0, "hidden");
        dom.show(element);
        assert.ok(element.offsetWidth > 0, "shown again");
        assert.equal(element.style.display, "block", "computed display is stored");
        assert.equal(window.getComputedStyle(element).display, "block", "block again");
    });

    QUnit.test("setOffset", function (assert) {
        var host = t.createHost("position:absolute; left:4000px; top:3000px; width:100px; height:100px;");
        document.body.appendChild(host);
        window.scrollTo(300, 500);

        var element = dom.create("div");
        element.style.cssText = "width:50px; height:20px;";
        host.appendChild(element);

        dom.setOffset(element, { top: 3100, left: 4100 });
        assert.deepEqual(dom.offset(element), { top: 3100, left: 4100 }, "moved to the point");
        assert.equal(element.style.position, "relative", "a static element becomes relative");
        assert.deepEqual([element.style.top, element.style.left], ["100px", "100px"], "displacement is written to the styles");

        dom.setOffset(element, { top: 3050, left: 4050 });
        assert.deepEqual(dom.offset(element), { top: 3050, left: 4050 }, "moved again");
        assert.deepEqual([element.style.top, element.style.left], ["50px", "50px"], "new displacement");

        var absolute = dom.create("div");
        absolute.style.cssText = "position:absolute; left:7px; top:9px; width:10px; height:10px;";
        host.appendChild(absolute);
        dom.setOffset(absolute, { top: 3200, left: 4200 });
        assert.equal(absolute.style.position, "absolute", "position is kept");
        assert.deepEqual(dom.offset(absolute), { top: 3200, left: 4200 }, "absolute element");
        assert.deepEqual([absolute.style.top, absolute.style.left], ["200px", "200px"], "displacement of the absolute element");

        window.scrollTo(0, 0);
        document.body.removeChild(host);
    });
})();