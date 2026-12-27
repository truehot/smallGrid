(function (SmallGrid) {
    "use strict";

    var createGuid = function () {
        var t = [];
        for (var i = 0; i < 256; i++) {
            t[i] = i < 16 ? "0" + i.toString(16) : i.toString(16);
        }
        return function () {
            var e = Math.random() * 4294967295 | 0, n = Math.random() * 4294967295 | 0, r = Math.random() * 4294967295 | 0, i = Math.random() * 4294967295 | 0;
            return (t[e & 255] + t[e >> 8 & 255] + t[e >> 16 & 255] + t[e >> 24 & 255] + "-" + t[n & 255] + t[n >> 8 & 255] + "-" + t[n >> 16 & 15 | 64] + t[n >> 24 & 255] + "-" + t[r & 63 | 128] + t[r >> 8 & 255] + "-" + t[r >> 16 & 255] + t[r >> 24 & 255] + t[i & 255] + t[i >> 8 & 255] + t[i >> 16 & 255] + t[i >> 24 & 255]).toLowerCase();
        };
    }();

    var createId = function () {
        var lastId = 0;
        return function () {
            return "" + lastId++;
        };
    }();


    function isFunction(funcName, obj) {
        return obj && funcName && funcName in obj && typeof obj[funcName] === "function";
    }

    function isProperty(property, obj) {
        return property && property in obj;
    }

    function parseBool(str) {
        return (/^true$/i).test(str);
    }

    function measureMaxSupportedCssHeight() {
        var incHeight = 1000000, supportedHeight = 1000000, el = document.createElement("div");

        el.style.display = "none";
        document.body.appendChild(el);

        do {
            el.style.height = supportedHeight + "px";
            if (SmallGrid.Dom.contentHeight(el) === supportedHeight) {
                supportedHeight += incHeight;
            } else {
                break;
            }
        } while (supportedHeight < 16000000);

        document.body.removeChild(el);
        return supportedHeight - incHeight;
    }

    function measureScrollbar() {
        var el = document.createElement("div");
        el.style.cssText = "position:absolute; top:-100px; left:-100px; width:100px; height:100px; overflow:scroll;";
        document.body.appendChild(el);

        var dim = {
            width: SmallGrid.Dom.contentWidth(el) - el.clientWidth,
            height: SmallGrid.Dom.contentHeight(el) - el.clientHeight
        };

        document.body.removeChild(el);
        return dim;
    }


    function measureTableCellDiff(cssClass) {
        var table = document.createElement("table");
        table.className = "grid-content-table";
        table.style.cssText = "position:absolute; top:-100px; left:-100px;";
        table.innerHTML = "<tbody><tr><td class='" + cssClass + "' style='width:5px; height:5px;'>-</td></tr></tbody>";
        document.body.appendChild(table);

        var cell = table.querySelector("td");

        var cellDiff = {
            width: SmallGrid.Dom.outerWidth(cell) - SmallGrid.Dom.contentWidth(cell),
            height: SmallGrid.Dom.outerHeight(cell) - SmallGrid.Dom.contentHeight(cell)
        };

        document.body.removeChild(table);

        return cellDiff;
    }

    // Text that is safe inside of an element and of a quoted attribute, an empty string for null and undefined.
    function escapeHtml(value) {
        return value !== null && value !== undefined ? value.toString().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&#039;").replace(/"/g, "&quot;") : "";
    }

    function changeSortOrder(sortOrder) {
        return sortOrder < 0 ? 1 : -1;
    }

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Utils": {
            "changeSortOrder": changeSortOrder,
            "createGuid": createGuid,
            "createId": createId,
            "escapeHtml": escapeHtml,
            "isFunction": isFunction,
            "isProperty": isProperty,
            "measureCellDiff": measureTableCellDiff,
            "measureMaxSupportedCssHeight": measureMaxSupportedCssHeight,
            "measureScrollbar": measureScrollbar,
            "parseBool": parseBool
        }
    });

})(window.SmallGrid = window.SmallGrid || {});