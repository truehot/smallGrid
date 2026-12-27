//helpers shared by the tests, only with the browser API: the tests must not depend on what the grid is built with
var TestHelpers = (function () {
    "use strict";

    //the grid styles are switched on only for the tests which ask for them, see gridModule
    var gridStyles = document.getElementById("grid-styles").sheet;
    gridStyles.disabled = true;

    //Events
    function createEvent(type, options) {
        var init = { bubbles: true, cancelable: true };
        for (var key in options || {}) init[key] = options[key];

        if (/^key/.test(type)) return new KeyboardEvent(type, init);
        if (type === "wheel") return new WheelEvent(type, init);
        if (/^(click|dblclick|contextmenu|mouse)/.test(type)) return new MouseEvent(type, init);
        return new Event(type, init);
    }

    //returns false when the default action was prevented
    function fire(target, type, options) {
        return target.dispatchEvent(createEvent(type, options));
    }

    //mouse event at the position relative to the document
    function fireAt(target, type, pageX, pageY) {
        return fire(target, type, { clientX: pageX - window.pageXOffset, clientY: pageY - window.pageYOffset });
    }

    //the browser sends both events of a pair, so the tests do it too
    function mouseEnter(target) {
        fire(target, "mouseover", { relatedTarget: document.body });
        fire(target, "mouseenter", { relatedTarget: document.body, bubbles: false });
    }

    function mouseLeave(target) {
        fire(target, "mouseout", { relatedTarget: document.body });
        fire(target, "mouseleave", { relatedTarget: document.body, bubbles: false });
    }

    //DOM
    function createHost(style) {
        var host = document.createElement("div");
        host.style.cssText = style || "width:500px; height:300px;";
        document.getElementById("qunit-fixture").appendChild(host);
        return host;
    }

    //adds the element to the end of the parent and returns it
    function append(parent, html) {
        parent.insertAdjacentHTML("beforeend", html);
        return parent.lastElementChild;
    }

    function find(root, selector) {
        return root.querySelector(selector);
    }

    function findAll(root, selector) {
        return Array.prototype.slice.call(root.querySelectorAll(selector));
    }

    function isShown(element) {
        return element.offsetWidth > 0 || element.offsetHeight > 0;
    }

    //position relative to the document
    function position(element) {
        var rect = element.getBoundingClientRect();
        return { left: rect.left + window.pageXOffset, top: rect.top + window.pageYOffset };
    }

    function scrollbarWidth() {
        var element = createHost("position:absolute; width:100px; height:100px; overflow:scroll;");
        var width = 100 - element.clientWidth;
        element.parentNode.removeChild(element);
        return width;
    }

    //resolves when the check returns a truthy value: the grid delays some renders
    function waitFor(check) {
        return new Promise(function (resolve, reject) {
            var started = Date.now();
            (function next() {
                var result = check();
                if (result) return resolve(result);
                if (Date.now() - started > 3000) return reject(new Error("Timeout: " + check));
                setTimeout(next, 10);
            })();
        });
    }

    //Grid
    function gridModule(name) {
        QUnit.module(name, {
            beforeEach: function () {
                gridStyles.disabled = false;
            },
            afterEach: function () {
                gridStyles.disabled = true;
            }
        });
    }

    //only the listed plugins are enabled
    function createGrid(host, items, columns, plugins, options) {
        var settings = { plugins: {} };
        for (var key in options || {}) settings[key] = options[key];

        ["AutoResize", "ColumnSort", "ColumnResize", "RowSelection", "CellEdit", "ColumnCheckbox", "ColumnFilterMenu", "ColumnPickerMenu", "Footer", "CellAlign"].forEach(function (name) {
            settings.plugins[name] = (plugins || {})[name] || { enabled: false };
        });

        return SmallGrid.Grid.Create(host, items, columns, settings);
    }

    function headerCell(host, index) {
        return findAll(host, ".grid-header-table td")[index];
    }

    function cell(host, rowIndex, columnIndex) {
        return find(host, ".grid-content-table tbody").rows[rowIndex].cells[columnIndex];
    }

    function columnTexts(host, columnIndex) {
        return findAll(host, ".grid-content-table tbody tr").map(function (row) {
            return row.cells[columnIndex].textContent;
        });
    }

    return {
        "append": append,
        "cell": cell,
        "columnTexts": columnTexts,
        "createGrid": createGrid,
        "createHost": createHost,
        "find": find,
        "findAll": findAll,
        "fire": fire,
        "fireAt": fireAt,
        "gridModule": gridModule,
        "headerCell": headerCell,
        "isShown": isShown,
        "mouseEnter": mouseEnter,
        "mouseLeave": mouseLeave,
        "position": position,
        "scrollbarWidth": scrollbarWidth,
        "waitFor": waitFor
    };
})();
