(function (SmallGrid) {
    "use strict";

    // DOM and object helpers that provide the behaviour the grid used to get from the jquery library.
    SmallGrid.Dom = {
        "contentHeight": contentHeight,
        "contentWidth": contentWidth,
        "create": create,
        "empty": empty,
        "extend": extend,
        "hide": hide,
        "index": index,
        "offset": offset,
        "outerHeight": outerHeight,
        "outerWidth": outerWidth,
        "remove": remove,
        "setOffset": setOffset,
        "setStyles": setStyles,
        "setValue": setValue,
        "show": show,
        "toElement": toElement,
        "toggleClass": toggleClass
    };

    var hasOwn = Object.prototype.hasOwnProperty;
    var toString = Object.prototype.toString;

    // Objects created by {} or new Object. Everything else is copied by reference.
    function isPlainObject(obj) {
        if (toString.call(obj) !== "[object Object]" || obj.nodeType || obj === obj.window) {
            return false;
        }
        return !obj.constructor || hasOwn.call(obj.constructor.prototype, "isPrototypeOf");
    }

    // extend([deep], target, ...sources) skips undefined, unlike Object.assign, and __proto__, which would change every object.
    function extend() {
        var deep = arguments[0] === true;
        var i = deep ? 1 : 0;
        var target = arguments[i];

        for (i++; i < arguments.length; i++) {
            var source = arguments[i];
            for (var name in source) {
                var value = source[name];

                if (value === undefined || value === target || name === "__proto__") {
                    continue;
                }

                if (deep && Array.isArray(value)) {
                    value = extend(true, Array.isArray(target[name]) ? target[name] : [], value);
                } else if (deep && isPlainObject(value)) {
                    value = extend(true, isPlainObject(target[name]) ? target[name] : {}, value);
                }
                target[name] = value;
            }
        }
        return target;
    }

    // Takes an element, a selector or a list with one element (a jQuery object); nodeType goes first, because a form has a length too.
    function toElement(container) {
        var list = typeof container === "string" ? document.querySelectorAll(container) : container;

        if (list && list.nodeType) {
            return list;
        }

        if (!list || !list.length) {
            throw new TypeError("Container is not defined or does not exist in the DOM.");
        }

        if (list.length !== 1) {
            throw new TypeError("There should be only 1 container.");
        }

        return list[0];
    }

    function create(tag, className) {
        var element = document.createElement(tag);
        if (className) {
            element.className = className;
        }
        return element;
    }

    // replaceChildren is not available in Chrome 47.
    function empty(element) {
        while (element.firstChild) {
            element.removeChild(element.firstChild);
        }
    }

    // Position among the sibling elements.
    function index(element) {
        var result = 0;
        while ((element = element.previousElementSibling)) {
            result++;
        }
        return result;
    }

    function remove(element) {
        if (element.parentNode) {
            element.parentNode.removeChild(element);
        }
    }

    // An empty value is an empty string: the browser would show undefined as text.
    function setValue(element, value) {
        element.value = value === undefined || value === null ? "" : value;
    }

    // Several classes at once and an empty value are skipped: classList.add throws on them.
    function toggleClass(element, classes, isOn) {
        var names = (classes || "").split(" ");
        for (var i = 0; i < names.length; i++) {
            if (!names[i]) {
                continue;
            }
            if (isOn) {
                element.classList.add(names[i]);
            } else {
                element.classList.remove(names[i]);
            }
        }
    }

    // Numbers are pixels. The browser ignores a negative size, so it is replaced with 0.
    function setStyles(element, styles) {
        for (var name in styles) {
            var value = styles[name];

            if (typeof value === "number") {
                if (isNaN(value)) {
                    continue;
                }
                value = (name === "width" || name === "height" ? Math.max(value, 0) : value) + "px";
            }

            if (value !== undefined && value !== null) {
                element.style[name] = value;
            }
        }
    }

    // Position relative to the document, 0 for an element outside of it.
    function offset(element) {
        var root = element.ownerDocument.documentElement;
        if (!root.contains(element)) {
            return { top: 0, left: 0 };
        }

        var rect = element.getBoundingClientRect();
        return {
            top: rect.top + window.pageYOffset - root.clientTop,
            left: rect.left + window.pageXOffset - root.clientLeft
        };
    }

    function hide(element) {
        element.style.display = "none";
    }

    // Drops display: none and stores the computed display: the window is inline-block again, block without the grid styles.
    function show(element) {
        if (element.style.display !== "none" && getStyle(element, "display") !== "none") {
            return;
        }

        element.style.display = "";

        var display = getStyle(element, "display");
        element.style.display = display === "" || display === "none" ? "block" : display;
    }

    // Moves the element to a point of the document; a static element becomes relative to be movable.
    function setOffset(element, position) {
        var style = element.style;

        if (getStyle(element, "position") === "static") {
            style.position = "relative";
        }

        style.left = "0px";
        style.top = "0px";

        var current = offset(element);

        style.left = (position.left - current.left) + "px";
        style.top = (position.top - current.top) + "px";
    }

    // An element outside of the document has no computed styles, only its own ones.
    function getStyle(element, name) {
        return window.getComputedStyle(element)[name] || element.style[name];
    }

    function getNumber(element, name) {
        return parseFloat(getStyle(element, name)) || 0;
    }

    function getEdges(element, sides) {
        return sides.reduce(function (sum, side) {
            return sum + getNumber(element, "padding" + side) + getNumber(element, "border" + side + "Width");
        }, 0);
    }

    // Calls func while an element hidden with display:none has a layout.
    function withLayout(element, func) {
        if (element.offsetWidth !== 0 || !/^(none|table(?!-c[ea]).+)/.test(getStyle(element, "display"))) {
            return func();
        }

        var style = element.style;
        var position = style.position, visibility = style.visibility, display = style.display;

        style.position = "absolute";
        style.visibility = "hidden";
        style.display = "block";

        var result = func();

        style.position = position;
        style.visibility = visibility;
        style.display = display;

        return result;
    }

    // name is "width" or "height"; without a layout (hidden parent, detached element) the size comes from css.
    function measure(element, name, isOuter) {
        var sides = name === "width" ? ["Right", "Left"] : ["Top", "Bottom"];

        return withLayout(element, function () {
            var size = name === "width" ? element.offsetWidth : element.offsetHeight;
            var hasEdges = true;

            if (size <= 0) {
                var cssSize = getStyle(element, name);
                size = parseFloat(cssSize) || 0;

                if (/^[+-]?[\d.]+(?!px)[a-z%]+$/i.test(cssSize)) {
                    return size;
                }
                hasEdges = getStyle(element, "boxSizing") === "border-box";
            }

            if (isOuter === hasEdges) {
                return size;
            }
            return isOuter ? size + getEdges(element, sides) : size - getEdges(element, sides);
        });
    }

    function contentWidth(element) {
        return measure(element, "width", false);
    }

    function contentHeight(element) {
        return measure(element, "height", false);
    }

    function outerWidth(element) {
        return measure(element, "width", true);
    }

    function outerHeight(element) {
        return measure(element, "height", true);
    }

})(window.SmallGrid = window.SmallGrid || {});