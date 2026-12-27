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

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Callback": {
            "Handler": CallbackHandler,
            "Create": Create
        }
    });

    function CallbackHandler() {
        this.handlers = [];
        this.isLocked = false;
        this.lockedData = [];
    }

    CallbackHandler.prototype.subscribe = function (func) {
        if (typeof func === "function") {
            this.handlers.push(func);
        }
        return this;
    };

    CallbackHandler.prototype.unsubscribe = function (func) {
        for (var i = this.handlers.length - 1; i >= 0; i--) {
            if (this.handlers[i] === func) {
                this.handlers.splice(i, 1);
            }
        }
        return this;
    };

    CallbackHandler.prototype.unsubscribeAll = function () {
        this.handlers = [];
        return this;
    };

    CallbackHandler.prototype.notify = function () {
        var result = arguments[0];

        if (this.isLocked === true) {
            this.lockedData.push(result);
            return result;
        }

        for (var i = 0, len = this.handlers.length; i < len; i++) {
            result = this.handlers[i].apply(null, arguments);
        }
        return result;
    };

    CallbackHandler.prototype.lock = function () {
        this.isLocked = true;
        this.lockedData = [];
    };

    CallbackHandler.prototype.notifyLocked = function () {
        this.isLocked = false;
        return this.notify({ data: this.lockedData });
    };


    function Create() {
        return new CallbackHandler();
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Event": {
            "Data": EventData,
            "Handler": EventHandler,
            "Create": Create
        }
    });

    function EventData(data) {
        for (var key in data) {
            if (data.hasOwnProperty(key)) {
                this[key] = data[key];
            }
        }

        var isPropagationStopped = false;
        var isImmediatePropagationStopped = false;
        var isDefaultPrevented = false;

        this.preventDefault = function () {
            if (data && "event" in data && typeof data.event.preventDefault === "function") {
                data.event.preventDefault();
            }
            isDefaultPrevented = true;
        };

        this.isDefaultPrevented = function () {
            return isDefaultPrevented;
        };

        this.stopPropagation = function () {
            if (data && "event" in data && typeof data.event.stopPropagation === "function") {
                data.event.stopPropagation();
            }
            isPropagationStopped = true;
        };

        this.isPropagationStopped = function () {
            return isPropagationStopped;
        };

        this.stopImmediatePropagation = function () {
            if (data && "event" in data && typeof data.event.stopImmediatePropagation === "function") {
                data.event.stopImmediatePropagation();
            }
            isImmediatePropagationStopped = true;
        };

        this.isImmediatePropagationStopped = function () {
            return isImmediatePropagationStopped;
        };
    }

    function EventHandler() {
        this.handlers = [];
    }

    EventHandler.prototype.subscribe = function (func) {
        if (typeof func === "function") {
            this.handlers.push(func);
        }
        return this;
    };

    EventHandler.prototype.unsubscribe = function (func) {
        for (var i = this.handlers.length - 1; i >= 0; i--) {
            if (this.handlers[i] === func) {
                this.handlers.splice(i, 1);
            }
        }
        return this;
    };

    EventHandler.prototype.unsubscribeAll = function () {
        this.handlers = [];
        return this;
    };

    EventHandler.prototype.notify = function (eventData) {
        if (typeof eventData !== EventData) {
            eventData = new EventData(eventData);
        }

        for (var i = 0, len = this.handlers.length; i < len && eventData.isImmediatePropagationStopped() === false; i++) {
            if (this.handlers[i].call(null, eventData) === false) {
                this.stopImmediatePropagation();
                break;
            }
        }
    };


    function Create() {
        return new EventHandler();
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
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

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Column": {
            "Create": CreateModel,
            "Model": ColumnModel,
            "ColumnData": ColumnData
        }
    });

    function ColumnData() { }
    ColumnData.prototype.align = "";//column cells align - "" / center / right
    ColumnData.prototype.cellCssClass = "";//css class for column cells
    ColumnData.prototype.editable = true; //true when column cells editable
    ColumnData.prototype.editor = undefined; // name of editor
    ColumnData.prototype.editMode = false; //true when column cell in editMode
    ColumnData.prototype.field = ""; //cell content will be taken from value of this property in row
    ColumnData.prototype.filterable = false;//true when column is filterable
    ColumnData.prototype.formatter = "Default";//default cell content formatter
    ColumnData.prototype.headerFormatter = "Default";//default header cell content formatter
    ColumnData.prototype.headerCssClass = "";//css class for column header cell
    ColumnData.prototype.hidden = false;//true when column is visible
    ColumnData.prototype.id = undefined;//column unique indicator
    ColumnData.prototype.item = null;
    ColumnData.prototype.maxWidth = 9999;
    ColumnData.prototype.minWidth = 25;
    ColumnData.prototype.name = "";//column title in grid header
    ColumnData.prototype.resizeable = true;//true when column resizeable
    ColumnData.prototype.sortable = true;//true when column sortable
    ColumnData.prototype.sortComparer = "Default";
    ColumnData.prototype.sortOrder = 0;//0, 1, -1
    ColumnData.prototype.width = 50;

    function ColumnModel(settings) {
        var self = this;
        var data = [];

        this.items = {

            addItem: function (item) {
                addColumn(createColumn(item));
                return self;
            },

            addItems: function (items) {
                if (items.length) {
                    self.onChange.lock();
                    for (var i = 0, len = items.length; i < len; i++) {
                        self.items.addItem(items[i]);
                    }
                    self.onChange.notifyLocked();
                }
                return self;
            },

            deleteItems: function () {
                return deleteColumns();
            },

            deleteItemById: function (id) {
                return deleteColumnById(id);
            },

            getItems: function () {
                var result = [];
                for (var i = 0, len = data.length; i < len; i++) {
                    result.push(data[i].item);
                }
                return result;
            },

            setItems: function (items) {
                if (items.length) {
                    self.onChange.lock();
                    data = [];
                    for (var i = 0, len = items.length; i < len; i++) {
                        self.items.addItem(items[i]);
                    }
                    self.onChange.notifyLocked();
                }
                return self;
            },

            updateItemById: function (id, item) {
                for (var i = 0, len = data.length; i < len; i++) {
                    if (data[i].id === id) {
                        data[i].item = item;
                        self.onChange.notify({ "id": id });
                        break;
                    }
                }
                return self;
            },

            updateItemByIndex: function (idx, item) {
                if (data[idx]) {
                    data[idx].item = item;
                    self.onChange.notify({ "id": data[idx].id });
                }
                return self;
            }
        };

        function destroy() {
            data = [];
        }

        function filter(callback) {
            if (data.length) {
                return data.filter(callback);
            }
            return [];
        }

        function reduce(callback, initialValue) {
            if (data.length) {
                return data.reduce(callback, initialValue);
            }
        }

        function sort(comparer) {
            if (data.length) {
                data.sort(comparer);
            }
            return self;
        }

        function isEmpty() {
            return data.length === 0;
        }

        function total() {
            return data.length;
        }

        function addColumn(column) {
            if (column instanceof ColumnData) {
                data.push(column);
                self.onChange.notify({ "id": column.id });
            }
            return self;
        }

        function addColumns(columns) {
            if (columns.length) {
                self.onChange.lock();
                for (var i = 0, len = columns.length; i < len; i++) {
                    addColumn(columns[i]);
                }

                self.onChange.notifyLocked();
            }
            return self;
        }

        function deleteColumn(column) {
            if (column instanceof ColumnData) {
                deleteColumnById(column.id);
            }
            return self;
        }

        function deleteColumnById(id) {
            for (var i = 0, len = data.length; i < len; i++) {
                if (data[i].id === id) {
                    data.splice(i, 1);
                    self.onChange.notify({ "id": id });
                    break;
                }
            }
            return self;
        }

        function deleteColumnByIndex(idx) {
            if (data[idx]) {
                var id = data[idx].id;
                data.splice(idx, 1);
                self.onChange.notify({ "id": id });
            }
            return self;
        }

        function deleteColumns() {
            if (data.length) {
                self.onChange.lock();
                data = [];
                self.onChange.notifyLocked();
            }
            return self;
        }

        function getColumnById(id) {
            for (var i = 0, len = data.length; i < len; i++) {
                if (data[i].id === id) {
                    return data[i];
                }
            }
        }

        function getColumnByIndex(idx) {
            return data[idx];
        }

        function getColumnIdByIndex(idx) {
            return data[idx].id;
        }

        function getColumnIndexById(id) {
            for (var i = 0, len = data.length; i < len; i++) {
                if (data[i].id === id) {
                    return i;
                }
            }
            return -1;
        }

        function getColumnPropertyById(id, propertyName) {
            var column = getColumnById(id);
            if (column && propertyName && propertyName in column) {
                return column[propertyName];
            }
        }

        function getColumnPropertyByIndex(idx, propertyName) {
            var column = getColumnByIndex(idx);
            if (column && propertyName && propertyName in column) {
                return column[propertyName];
            }
        }

        function getColumns() {
            return data;
        }

        function insertColumnAfterId(id, column) {
            insertColumnAfterIndex(
                getColumnIndexById(id),
                column
            );
            return self;
        }

        function insertColumnAfterIndex(idx, column) {
            if (column instanceof ColumnData) {
                data.splice(
                    idx + 1,
                    0,
                    column
                );
                self.onChange.notify({ "id": column.id });
            }
            return self;
        }

        function insertColumnBeforeId(id, column) {
            insertColumnBeforeIndex(
                getColumnIndexById(id),
                column
            );
            return self;
        }

        function insertColumnBeforeIndex(idx, column) {
            if (column instanceof ColumnData) {
                data.splice(
                    idx,
                    0,
                    column
                );
                self.onChange.notify({ "id": column.id });
            }
            return self;
        }

        function setColumnPropertyById(id, propertyName, propertyValue) {
            for (var i = 0, len = data.length; i < len; i++) {
                if (data[i].id === id) {
                    if (propertyName) {
                        data[i][propertyName] = propertyValue;
                        self.onChange.notify({ "id": id });
                    }
                    break;
                }
            }
            return self;
        }

        function setColumnPropertyByIndex(idx, propertyName, propertyValue) {
            if (propertyName && data[idx]) {
                data[idx][propertyName] = propertyValue;
                self.onChange.notify({ "id": data[idx].id });
            }
            return self;
        }

        function setColumns(columns) {
            if (columns.length) {
                self.onChange.lock();
                data = [];
                for (var i = 0, len = columns.length; i < len; i++) {
                    addColumn(columns[i]);
                }

                self.onChange.notifyLocked();
            }
            return self;
        }

        function setColumnsProperty(propertyName, propertyValue) {
            self.onChange.lock();
            for (var i = 0, len = data.length; i < len; i++) {
                data[i][propertyName] = propertyValue;
                self.onChange.notify({ "id": data[i].id });
            }
            self.onChange.notifyLocked();
            return self;
        }

        function updateColumn(column) {
            if (column instanceof ColumnData) {
                updateColumnById(column.id, column);
            }
            return self;
        }

        function updateColumnById(id, column) {
            if (column instanceof ColumnData) {
                for (var i = 0, len = data.length; i < len; i++) {
                    if (data[i].id === id) {
                        data[i] = column;
                        self.onChange.notify({ "id": id });
                        break;
                    }
                }
            }
            return self;
        }

        function updateColumnByIndex(idx, column) {
            if (column instanceof ColumnData) {
                if (data[idx]) {
                    data[idx] = column;
                    self.onChange.notify({ "id": column.id });
                }
            }
            return self;
        }

        function updateColumns(columns) {
            if (columns.length) {
                self.onChange.lock();
                for (var i = 0, len = columns.length; i < len; i++) {
                    updateColumn(columns[i]);
                }
                self.onChange.notifyLocked();
            }
            return self;
        }

        function createColumn(item) {
            if (item instanceof Object) {
                var column = new ColumnData();

                if (SmallGrid.Utils.isProperty(settings.columns.idProperty, column)) {
                    column.id = column[settings.columns.idProperty];
                } else if (settings.columns.newIdType === "number") {
                    column.id = SmallGrid.Utils.createId();
                } else {
                    column.id = SmallGrid.Utils.createGuid();
                }

                column.name = item.name;
                column.field = item.field;
                column.item = item;

                if ("align" in item) column.align = item.align;
                if ("cellCssClass" in item) column.cellCssClass = item.cellCssClass;
                if ("editable" in item) column.editable = item.editable;
                if ("editor" in item) column.editor = item.editor;
                if ("editMode" in item) column.editMode = item.editMode;
                if ("filterable" in item) column.filterable = item.filterable;
                if ("formatter" in item) column.formatter = item.formatter;
                if ("headerFormatter" in item) column.headerFormatter = item.headerFormatter;
                if ("headerCssClass" in item) column.headerCssClass = item.headerCssClass;
                if ("hidden" in item) column.hidden = item.hidden;
                if ("maxWidth" in item) column.maxWidth = item.maxWidth;
                if ("minWidth" in item) column.minWidth = item.minWidth;
                if ("resizeable" in item) column.resizeable = item.resizeable;
                if ("sortable" in item) column.sortable = item.sortable;
                if ("sortOrder" in item) column.sortOrder = item.sortOrder;
                if ("sortComparer" in item) column.sortComparer = item.sortComparer;
                if ("width" in item) column.width = item.width;

                return column;
            }
        }

        SmallGrid.Dom.extend(this, {
            "destroy": destroy,

            "onChange": SmallGrid.Callback.Create(),

            "filter": filter,
            "reduce": reduce,
            "sort": sort,
            "total": total,

            "addColumn": addColumn,
            "addColumns": addColumns,
            "createColumn": createColumn,
            "deleteColumn": deleteColumn,
            "deleteColumnById": deleteColumnById,
            "deleteColumnByIndex": deleteColumnByIndex,
            "deleteColumns": deleteColumns,
            "getColumnById": getColumnById,
            "getColumnByIndex": getColumnByIndex,
            "getColumnIdByIndex": getColumnIdByIndex,
            "getColumnIndexById": getColumnIndexById,
            "getColumnPropertyById": getColumnPropertyById,
            "getColumnPropertyByIndex": getColumnPropertyByIndex,
            "getColumns": getColumns,
            "insertColumnAfterId": insertColumnAfterId,
            "insertColumnAfterIndex": insertColumnAfterIndex,
            "insertColumnBeforeId": insertColumnBeforeId,
            "insertColumnBeforeIndex": insertColumnBeforeIndex,
            "isEmpty": isEmpty,
            "setColumnPropertyById": setColumnPropertyById,
            "setColumnPropertyByIndex": setColumnPropertyByIndex,
            "setColumns": setColumns,
            "setColumnsProperty": setColumnsProperty,
            "updateColumn": updateColumn,
            "updateColumnById": updateColumnById,
            "updateColumnByIndex": updateColumnByIndex,
            "updateColumns": updateColumns
        });
    }

    function CreateModel(data, settings) {
        if (Array.isArray(data) === false) {
            throw new TypeError("Data is not defined");
        }

        if (settings instanceof Object === false) {
            throw new TypeError("Settings is not defined");
        }

        return new ColumnModel(settings).items.addItems(data);
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Row": {
            "Create": CreateModel,
            "Model": RowModel,
            "RowData": RowData
        }
    });

    function RowData() { }
    RowData.prototype.cellCssClass = "";// row based cell class
    RowData.prototype.disabled = false; // is row disabled
    RowData.prototype.editable = true; // true when row cells are editable
    RowData.prototype.editMode = false; // true when row cell in edit mode
    RowData.prototype.height = 20;// row height
    RowData.prototype.hidden = false;//row visibility
    RowData.prototype.id = undefined;// unique indicator
    RowData.prototype.item = null;//item data
    RowData.prototype.maxHeight = 200;// max row height
    RowData.prototype.minHeight = 20; // min row height
    RowData.prototype.rowCssClass = "";// whole row css class

    function RowModel(settings) {
        var self = this;
        var data = [];

        this.items = {

            addItem: function (item) {
                addRow(createRow(item));
                return self;
            },

            addItems: function (items) {
                if (items.length) {
                    self.onChange.lock();
                    for (var i = 0, len = items.length; i < len; i++) {
                        self.items.addItem(items[i]);
                    }
                    self.onChange.notifyLocked();
                }
                return self;
            },

            deleteItems: function () {
                return deleteRows();
            },

            deleteItemById: function (id) {
                return deleteRowById(id);
            },

            getItems: function () {
                var result = [];
                for (var i = 0, len = data.length; i < len; i++) {
                    result.push(data[i].item);
                }
                return result;
            },

            setItemsProperty: function (propertyName, propertyValue) {
                self.onChange.lock();
                for (var i = 0, len = data.length; i < len; i++) {
                    data[i].item[propertyName] = propertyValue;
                    self.onChange.notify({ "id": data[i].id });
                }
                self.onChange.notifyLocked();
                return self;
            },

            setItemPropertyById: function (id, propertyName, propertyValue) {
                for (var i = 0, len = data.length; i < len; i++) {
                    if (data[i].id === id) {
                        if (propertyName) {
                            data[i].item[propertyName] = propertyValue;
                            self.onChange.notify({ "id": id });
                        }
                        break;
                    }
                }
                return self;
            },

            setItemPropertyByIndex: function (idx, propertyName, propertyValue) {
                if (propertyName && data[idx]) {
                    data[idx].item[propertyName] = propertyValue;
                    self.onChange.notify({ "id": data[idx].id });
                }
                return self;
            },

            setItems: function (items) {
                if (items.length) {
                    self.onChange.lock();
                    data = [];
                    for (var i = 0, len = items.length; i < len; i++) {
                        self.items.addItem(items[i]);
                    }
                    self.onChange.notifyLocked();
                }
                return self;
            },

            updateItemById: function (id, item) {
                for (var i = 0, len = data.length; i < len; i++) {
                    if (data[i].id === id) {
                        data[i].item = item;
                        self.onChange.notify({ "id": id });
                        break;
                    }
                }
                return self;
            },

            updateItemByIndex: function (idx, item) {
                if (data[idx]) {
                    data[idx].item = item;
                    self.onChange.notify({ "id": data[idx].id });
                }
                return self;
            }
        };

        function destroy() {
            data = [];
        }

        function foreach(callback) {
            self.onChange.lock();
            for (var i = 0, len = data.length; i < len; ++i) {
                if (callback(data[i], i, data) !== false) {
                    self.onChange.notify({ "id": data[i].id });
                }
            }
            self.onChange.notifyLocked();
        }

        function filter(callback) {
            if (data.length) {
                return data.filter(callback);
            }
            return [];
        }

        function reduce(callback, initialValue) {
            if (data.length) {
                return data.reduce(callback, initialValue);
            }
        }

        function sort(comparer) {
            if (data.length) {
                data.sort(comparer);
            }
            return self;
        }

        function isEmpty() {
            return data.length === 0;
        }

        function total() {
            return data.length;
        }

        /*
         * Batch updates
         */
        function addRows(rows) {
            if (rows.length) {
                self.onChange.lock();
                for (var i = 0, len = rows.length; i < len; i++) {
                    addRow(rows[i]);
                }
                self.onChange.notifyLocked();
            }
            return self;
        }

        function updateRows(rows) {
            if (rows.length) {
                self.onChange.lock();
                for (var i = 0, len = rows.length; i < len; i++) {
                    updateRow(rows[i]);
                }
                self.onChange.notifyLocked();
            }
            return self;
        }

        function setRows(rows) {
            if (rows.length) {
                self.onChange.lock();
                data = [];
                for (var i = 0, len = rows.length; i < len; i++) {
                    addRow(rows[i]);
                }
                self.onChange.notifyLocked();
            }
            return self;
        }

        function setRowsProperty(propertyName, propertyValue) {
            self.onChange.lock();
            for (var i = 0, len = data.length; i < len; i++) {
                data[i][propertyName] = propertyValue;
                self.onChange.notify({ "id": data[i].id });
            }
            self.onChange.notifyLocked();
            return self;
        }

        function deleteRows() {
            if (data.length) {
                self.onChange.lock();
                data = [];
                self.onChange.notifyLocked();
            }
            return self;
        }

        /*
         * Single updates
         */
        function addRow(row) {
            if (row instanceof RowData) {
                data.push(row);
                self.onChange.notify({ "id": row.id });
            }
            return self;
        }

        function deleteRow(row) {
            if (row instanceof RowData) {
                deleteRowById(row.id);
            }
            return self;
        }

        function deleteRowById(id) {
            for (var i = 0, len = data.length; i < len; i++) {
                if (data[i].id === id) {
                    data.splice(i, 1);
                    self.onChange.notify({ "id": id });
                    break;
                }
            }
            return self;
        }

        function deleteRowByIndex(idx) {
            if (data[idx]) {
                var id = data[idx].id;
                data.splice(idx, 1);
                self.onChange.notify({ "id": id });
            }
            return self;
        }

        function getRowById(id) {
            for (var i = 0, len = data.length; i < len; i++) {
                if (data[i].id === id) {
                    return data[i];
                }
            }
        }

        function getRowByIndex(idx) {
            return data[idx];
        }

        function getRowIdByIndex(idx) {
            return data[idx].id;
        }

        function getRowIndexById(id) {
            for (var i = 0, len = data.length; i < len; i++) {
                if (data[i].id === id) {
                    return i;
                }
            }
            return -1;
        }

        function getRowPropertyById(id, propertyName) {
            var row = getRowById(id);
            if (row && propertyName && propertyName in row) {
                return row[propertyName];
            }
        }

        function getRowPropertyByIndex(idx, propertyName) {
            var row = getRowByIndex(idx);
            if (row && propertyName && propertyName in row) {
                return row[propertyName];
            }
        }

        function getRows() {
            return data;
        }

        function insertRowAfterId(id, row) {
            insertRowAfterIndex(
                getRowIndexById(id),
                row
            );
            return self;
        }

        function insertRowAfterIndex(idx, row) {
            if (row instanceof RowData) {
                data.splice(
                    idx + 1,
                    0,
                    row
                );
                self.onChange.notify({ "id": row.id });
            }
            return self;
        }

        function insertRowBeforeId(id, row) {
            insertRowBeforeIndex(
                getRowIndexById(id),
                row
            );
            return self;
        }

        function insertRowBeforeIndex(idx, row) {
            if (row instanceof RowData) {
                data.splice(
                    idx,
                    0,
                    row
                );
                self.onChange.notify({ "id": row.id });
            }
            return self;
        }

        function setRowPropertyById(id, propertyName, propertyValue) {
            for (var i = 0, len = data.length; i < len; i++) {
                if (data[i].id === id) {
                    if (propertyName) {
                        data[i][propertyName] = propertyValue;
                        self.onChange.notify({ "id": id });
                    }
                    break;
                }
            }
            return self;
        }

        function setRowPropertyByIndex(idx, propertyName, propertyValue) {
            if (propertyName && data[idx]) {
                data[idx][propertyName] = propertyValue;
                self.onChange.notify({ "id": data[idx].id });
            }
            return self;
        }

        function updateRow(row) {
            if (row instanceof RowData) {
                updateRowById(row.id, row);
            }
            return self;
        }

        function updateRowById(id, row) {
            if (row instanceof RowData) {
                for (var i = 0, len = data.length; i < len; i++) {
                    if (data[i].id === id) {
                        data[i] = row;
                        self.onChange.notify({ "id": id });
                        break;
                    }
                }
            }
            return self;
        }

        function updateRowByIndex(idx, row) {
            if (row instanceof RowData) {
                if (data[idx]) {
                    data[idx] = row;
                    self.onChange.notify({ "id": row.id });
                }
            }
            return self;
        }

        function createRow(item) {
            if (item instanceof Object) {
                var row = new RowData();

                if (SmallGrid.Utils.isProperty(settings.rows.idProperty, item)) {
                    row.id = item[settings.rows.idProperty];
                } else if (settings.rows.newIdType === "number") {
                    row.id = SmallGrid.Utils.createId();
                } else {
                    row.id = SmallGrid.Utils.createGuid();
                }

                row.item = item;

                if ("cellCssClass" in item) row.cellCssClass = item.cellCssClass;
                if ("disabled" in item) row.disabled = item.disabled;
                if ("editable" in item) row.editable = item.editable;
                if ("editMode" in item) row.editMode = item.editMode;
                if ("height" in item) row.height = item.height;
                if ("hidden" in item) row.hidden = item.hidden;
                if ("maxHeight" in item) row.maxHeight = item.maxHeight;
                if ("minHeight" in item) row.minHeight = item.minHeight;
                if ("rowCssClass" in item) row.rowCssClass = item.rowCssClass;

                return row;
            }
        }

        SmallGrid.Dom.extend(this, {
            "destroy": destroy,

            "onChange": SmallGrid.Callback.Create(),

            "foreach": foreach,
            "filter": filter,
            "reduce": reduce,
            "sort": sort,
            "total": total,

            "addRow": addRow,
            "addRows": addRows,
            "createRow": createRow,
            "deleteRow": deleteRow,
            "deleteRowById": deleteRowById,
            "deleteRowByIndex": deleteRowByIndex,
            "deleteRows": deleteRows,
            "getRowById": getRowById,
            "getRowByIndex": getRowByIndex,
            "getRowIdByIndex": getRowIdByIndex,
            "getRowIndexById": getRowIndexById,
            "getRowPropertyById": getRowPropertyById,
            "getRowPropertyByIndex": getRowPropertyByIndex,
            "getRows": getRows,
            "insertRowAfterId": insertRowAfterId,
            "insertRowAfterIndex": insertRowAfterIndex,
            "insertRowBeforeId": insertRowBeforeId,
            "insertRowBeforeIndex": insertRowBeforeIndex,
            "isEmpty": isEmpty,
            "setRowPropertyById": setRowPropertyById,
            "setRowPropertyByIndex": setRowPropertyByIndex,
            "setRows": setRows,
            "setRowsProperty": setRowsProperty,
            "updateRow": updateRow,
            "updateRowById": updateRowById,
            "updateRowByIndex": updateRowByIndex,
            "updateRows": updateRows
        });
    }

    function CreateModel(data, settings) {
        if (Array.isArray(data) === false) {
            throw new TypeError("Data is not defined");
        }

        if (settings instanceof Object === false) {
            throw new TypeError("Settings is not defined");
        }

        return new RowModel(settings).items.addItems(data);
    }
})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Query": {
            "Column": {
                "Request": Request,
                "Create": Create
            }
        }
    });

    function Request(dataModel) {

        function columnsRangeByWidth(center, width, outerWidth) {
            var calcWidth = 0, inRange = false, min = center - width - outerWidth, max = center + 2 * width + outerWidth, filterIndex = 0;
            return function (item, index, array) {
                if (item.hidden === true) return false;
                filterIndex++;

                inRange = min <= calcWidth && calcWidth <= max;
                calcWidth += outerWidth + item.width;

                if (inRange || (min <= calcWidth && calcWidth <= max)) {
                    item.calcWidth = calcWidth;
                    item.calcIndex = filterIndex;
                    return true;
                }

                return false;
            };
        }

        function getColumnsInRange(left, width, outerWidth) {
            return dataModel.filter(columnsRangeByWidth(left, width, outerWidth));
        }

        function getColumnsTotal(width) {
            var total = {
                width: 0,
                count: 0
            };
            var columns = dataModel.getColumns();

            for (var i = 0; i < columns.length; i++) {
                if (columns[i].hidden === true) continue;
                total.width += columns[i].width + width;
                total.count++;
            }

            return total;
        }

        SmallGrid.Dom.extend(this, {
            "getColumnsInRange": getColumnsInRange,
            "getColumnsTotal": getColumnsTotal
        });
    }

    function Create(dataModel) {
        if (dataModel instanceof SmallGrid.Column.Model === false) {
            throw new TypeError("Column model is not defined.");
        }

        return new SmallGrid.Query.Column.Request(dataModel);
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Column": {
            "Comparer": {
                "Default": mixedComparer,
                "Date": dateComparer,
                "Number": numberComparer,
                "String": stringComparer
            }
        }
    });

    function mixedComparer(settings) {
        return function (a, b) {
            var x = (settings.field in a.item) ? a.item[settings.field] : null,
                y = (settings.field in b.item) ? b.item[settings.field] : null;

            if (x instanceof Date && y instanceof Date) {
                x = x.getTime();
                y = y.getTime();
            } else if (!isNaN(parseFloat(x)) && isFinite(x)) {
                x++; y++;
            } else if (x && typeof x.toString === 'function' && y && typeof y.toString === 'function') {
                x = x.toString().toLowerCase();
                y = y.toString().toLowerCase();
            }
            return (x == y ? 0 : (x > y ? settings.sortOrder : -settings.sortOrder));
        };
    }

    function numberComparer(settings) {
        var sortOrder = settings.sortOrder;
        return function (a, b) {
            var x = (settings.field in a.item) ? a.item[settings.field] : null,
                y = (settings.field in b.item) ? b.item[settings.field] : null;
            return (x - y) * sortOrder;
        };
    }

    function localeStringComparer(settings) {
        var sortOrder = settings.sortOrder;
        return function (a, b) {
            var x = (settings.field in a.item && typeof a.item[settings.field] === 'string') ? a.item[settings.field].toLowerCase() : null,
                y = (settings.field in b.item && typeof b.item[settings.field] === 'string') ? b.item[settings.field].toLowerCase() : null;
            return x.localeCompare(y) * sortOrder;
        };
    }

    function stringComparer(settings) {
        var sortOrder = settings.sortOrder;
        return function (a, b) {
            var x = (settings.field in a.item && typeof a.item[settings.field] === 'string') ? a.item[settings.field].toLowerCase() : null,
                y = (settings.field in b.item && typeof b.item[settings.field] === 'string') ? b.item[settings.field].toLowerCase() : null;

            return (x == y ? 0 : (x > y ? 1 * sortOrder : -1 * sortOrder));
        };
    }

    function dateComparer(settings) {
        var sortOrder = settings.sortOrder;
        return function (a, b) {
            var x = (settings.field in a.item) ? a.item[settings.field] : null,
                y = (settings.field in b.item) ? b.item[settings.field] : null;
            return (new Date(x) - new Date(y)) * sortOrder;
        };
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Query": {
            "Filter": FilterQuery
        }
    });

    function FilterQuery(field) {
        var self = this,
            query = [],
            id = SmallGrid.Utils.createGuid();

        function getId() {
            return id;
        }

        function getField() {
            return field;
        }

        function clear() {
            query = [];
            return self;
        }

        function get() {
            return query;
        }

        function add(type, str) {
            if (type in self) {
                return self[type](str === undefined || str === null ? "" : str);
            }
            throw new TypeError("Type " + type + " not found.");
        }

        function and() {
            query.push({ action: "and" });
            return self;
        }

        function or() {
            query.push({ action: "or" });
            return self;
        }

        function eq(value) {
            query.push({ action: "eq", "value": value });
            return self;
        }

        function neq(value) {
            query.push({ action: "neq", "value": value });
            return self;
        }

        function startswith(value) {
            query.push({ action: "startsWith", "value": value });
            return self;
        }

        function endswith(value) {
            query.push({ action: "endsWith", "value": value });
            return self;
        }

        function contains(value) {
            query.push({ action: "contains", "value": value });
            return self;
        }

        function doesnotcontain(value) {
            query.push({ action: "doesNotContain", "value": value });
            return self;
        }

        SmallGrid.Dom.extend(this, {
            "getId": getId,
            "getField": getField,

            "clear": clear,
            "get": get,
            "add": add,

            "and": and,
            "or": or,

            "contains": contains,
            "doesnotcontain": doesnotcontain,
            "endswith": endswith,
            "eq": eq,
            "neq": neq,
            "startswith": startswith
        });
    }
})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Query": {
            "Row": {
                "Request": Request,
                "Create": CreateRequest
            }
        }
    });

    function Request(dataModel) {

        // Loose equality on purpose: the menu gives strings, the rows can have numbers.
        var conditions = {
            'eq': function (data, value) {
                return data == value;
            },
            'neq': function (data, value) {
                return data != value;
            },
            'startsWith': function (data, value) {
                return ('' + data).indexOf(value) === 0;
            },
            'endsWith': function (data, value) {
                var text = '' + data;
                return text.indexOf(value, text.length - ('' + value).length) !== -1;
            },
            'contains': function (data, value) {
                return ('' + data).indexOf(value) !== -1;
            },
            'doesNotContain': function (data, value) {
                return ('' + data).indexOf(value) === -1;
            }
        };

        // Splits the conditions by "or"; inside of a group all of them have to match.
        function getConditionGroups(queries) {
            var groups = [[]];
            for (var i = 0; i < queries.length; i++) {
                if (queries[i].action === 'or') {
                    groups.push([]);
                } else if (conditions.hasOwnProperty(queries[i].action)) {
                    groups[groups.length - 1].push(queries[i]);
                }
            }
            return groups.filter(function (group) {
                return group.length > 0;
            });
        }

        function isMatched(data, groups) {
            return groups.some(function (group) {
                return group.every(function (query) {
                    return conditions[query.action](data, query.value);
                });
            });
        }

        // Returns undefined when there is nothing to filter by.
        function getFilterFunc(filters) {
            var rules = (filters || []).map(function (filter) {
                return { field: filter.getField(), groups: getConditionGroups(filter.get()) };
            }).filter(function (rule) {
                return rule.groups.length > 0;
            });

            if (rules.length) {
                return function (row) {
                    return rules.every(function (rule) {
                        return isMatched(row.item[rule.field], rule.groups);
                    });
                };
            }
        }

        function rowsRangeByHeight(center, height, outerHeight, filter) {
            var calcHeight = 0, inRange = false, min = center - height - outerHeight, max = center + 2 * height + outerHeight, filterIndex = 0;
            return function (item, index, array) {
                if (filter && (filter(item) === false) || (item.hidden === true)) return false;
                filterIndex++;

                inRange = min <= calcHeight && calcHeight <= max;
                calcHeight += outerHeight + item.height;

                if (inRange || (min <= calcHeight && calcHeight <= max)) {
                    item.calcHeight = calcHeight;
                    item.calcIndex = filterIndex;
                    return true;
                }

                return false;
            };
        }

        /* 
         * Public API
         */
        function getRowsCallback(callback, filters) {
            if (callback && typeof callback === "function") {
                var filter = getFilterFunc(filters);
                dataModel.foreach(function (item, index, array) {
                    if (filter && (filter(item) === false) || (item.hidden === true)) return false;
                    return callback(item, index, array);
                });
            }
        }

        function getRowsInRange(top, height, outerHeight, sorters, filters) {
            for (var i = 0; i < sorters.length; i++) {
                dataModel.sort(
                    SmallGrid.Column.Comparer[sorters[i].getSortComparer()]({
                        "sortOrder": sorters[i].getSortOrder(),
                        "field": sorters[i].getField()
                    })
                );
            }

            return dataModel.filter(rowsRangeByHeight(top, height, outerHeight, getFilterFunc(filters)));
        }

        function getRowsTotal(height, filters) {
            var total = {
                height: 0,
                count: 0
            };
            var rows = dataModel.getRows();
            var filter = getFilterFunc(filters);

            for (var i = 0; i < rows.length; i++) {
                if ((filter && (filter(rows[i]) === false)) || (rows[i].hidden === true)) continue;
                total.height += rows[i].height + height;
                total.count++;
            }
            return total;
        }

        SmallGrid.Dom.extend(this, {
            "getRowsInRange": getRowsInRange,
            "getRowsCallback": getRowsCallback,
            "getRowsTotal": getRowsTotal
        });
    }

    function CreateRequest(dataModel) {
        if (dataModel instanceof SmallGrid.Row.Model === false) {
            throw new TypeError("Rows model is not defined.");
        }

        return new SmallGrid.Query.Row.Request(dataModel);
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Query": {
            "Sorter": SorterQuery
        }
    });

    function SorterQuery(field, sortOrder, sortComparer) {
        var self = this,
            id = SmallGrid.Utils.createGuid();

        function getId() {
            return id;
        }

        function getField() {
            return field;
        }

        function getSortOrder() {
            return sortOrder;
        }

        function getSortComparer() {
            return sortComparer;
        }

        SmallGrid.Dom.extend(this, {
            "getId": getId,
            "getField": getField,
            "getSortOrder": getSortOrder,
            "getSortComparer": getSortComparer
        });
    }
})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "View": {
            "Builder": {
                "Create": Create,
                "Builder": Builder
            }
        }
    });

    function Builder(settings) {
        var self = this;

        /*
         * Structure
         */
        function buildViewPortElements(container) {
            var el = {
                'headerCol': null,
                'headerTbody': null,
                'headerTable': null,
                'headerWrap': null,
                'contentCol': null,
                'contentTbody': null,
                'contentTable': null,
                'contentWrap': null,
                'header': null,
                'content': null,
                'footer': null,
                'viewport': null,
                'container': container
            };

            //create
            el['viewport'] = SmallGrid.Dom.create("div", "grid-viewport");
            el['header'] = SmallGrid.Dom.create("div", "grid-header");
            el['content'] = SmallGrid.Dom.create("div", "grid-content");
            el['footer'] = SmallGrid.Dom.create("div", "grid-footer");

            el['headerCol'] = SmallGrid.Dom.create("colgroup");
            el['headerTable'] = SmallGrid.Dom.create("table", "grid-header-table");
            el['headerTbody'] = SmallGrid.Dom.create("tbody");
            el['headerWrap'] = SmallGrid.Dom.create("div", "grid-header-wrap");

            el['contentCol'] = SmallGrid.Dom.create("colgroup");
            el['contentTable'] = SmallGrid.Dom.create("table", "grid-content-table");
            el['contentTbody'] = SmallGrid.Dom.create("tbody");
            el['contentWrap'] = SmallGrid.Dom.create("div", "grid-content-wrap");

            //header part
            el['headerTable'].appendChild(el['headerCol']);
            el['headerTable'].appendChild(el['headerTbody']);
            el['headerWrap'].appendChild(el['headerTable']);
            el['header'].appendChild(el['headerWrap']);

            //content part
            el['contentTable'].appendChild(el['contentCol']);
            el['contentTable'].appendChild(el['contentTbody']);
            el['contentWrap'].appendChild(el['contentTable']);
            el['content'].appendChild(el['contentWrap']);

            //main structure
            el['viewport'].appendChild(el['header']);
            el['viewport'].appendChild(el['content']);
            el['viewport'].appendChild(el['footer']);

            if (settings.header.disableTextSelection) {
                SmallGrid.Dom.toggleClass(el['header'], settings.cssClass.disableTextSelection, true);
            }

            if (settings.rows.disableTextSelection) {
                SmallGrid.Dom.toggleClass(el['content'], settings.cssClass.disableTextSelection, true);
            }

            return el;
        }

        /*
         * Header columns
         */
        function buildHeaderColumnsHtml(columns, opts) {
            var html = "<tr class='" + settings.cssClass.headerRow + "'>";
            for (var i = 0, length = columns.length - 1; i <= length; i++) {
                html += buildHeaderColumnHtml(columns[i], opts, length === i);
            }

            if (opts.virtualColumnWidth >= 0 && settings.showLastColumn === true) {
                html += buildLastHeaderColumn(columns[i - 1], opts);
            }

            return html + "</tr>";
        }

        function buildHeaderColumnCss(column, opts, isLastColumn) {
            var cellCssClass = [settings.cssClass.headerCell];

            if (column.headerCssClass) {
                cellCssClass.push(column.headerCssClass);
            }

            if (isLastColumn && opts.hideColumnBorder) {
                cellCssClass.push(settings.cssClass.cellColumnLast);
            }

            if (column.sortable || column.filterable) {
                cellCssClass.push(settings.cssClass.cursorPointer);
            }

            return self.onHeaderColumnCss.notify(cellCssClass, { column: column, opts: opts, isLastColumn: isLastColumn }).join(" ");
        }

        function buildHeaderColumnHtml(column, opts, isLastColumn) {
            return "<td style='height:" + settings.header.height + "px' class='" + buildHeaderColumnCss(column, opts, isLastColumn) + "'>" + buildHeaderCellContentHtml(column) + "</td>";
        }

        function buildHeaderCellContentHtml(column) {
            var html = "<div class='" + settings.cssClass.headerCellDiv + "'><span class='" + settings.cssClass.headerColumnName + "'>" + (column.headerFormatter ? SmallGrid.Cell.HeaderFormatter[column.headerFormatter](column, settings) : (column.name || "")) + "</span>";

            if (column.sortable && column.sortOrder !== 0) {
                html += "<span class='" + (column.sortOrder === 1 ? settings.cssClass.headerSortUp : settings.cssClass.headerSortDown) + "' data-click-type='sort'></span>";
            }

            if (column.filterable) {
                html += "<span class='" + settings.cssClass.headerFilter + "' data-click-type='menu'></span>";
            }

            html += "</div>";

            if (column.resizeable) {
                html += "<span class='" + settings.cssClass.headerResizeHandle + "' data-click-type='resize'></span>";
            }

            return html;
        }

        function buildLastHeaderColumn(column, opts) {
            return "<td class='" + settings.cssClass.headerCell + ' ' + settings.cssClass.cellColumnLast + "' style='height:" + settings.header.height + "px'></td>";
        }

        /*
         * Cols
         */
        function buildColsHtml(columns, opts) {
            var html = '';
            for (var i = 0, length = columns.length; i < length; i++) {
                html += buildColHtml(columns[i]);
            }

            if (opts.virtualColumnWidth >= 0 && settings.showLastColumn === true) {
                html += buildLastColHtml(columns[i - 1], opts);
            }

            return html;
        }

        function buildColCss(column) {
            var cellCssClass = settings.cssClass.col;
            if (column.headerCssClass) {
                cellCssClass += " " + column.headerCssClass;
            }

            return cellCssClass;
        }

        function buildColHtml(column) {
            return "<col style='width:" + (column.width + settings.cellOuterSize.width) + "px;' class='" + buildColCss(column) + "'/>";
        }

        function buildLastColHtml(column, opts) {
            return "<col style='width:" + opts.virtualColumnWidth + "px;' class='" + settings.cssClass.col + " " + settings.cssClass.collLast + "'/>";
        }

        /*
         * Rows
         */
        function buildRowsHtml(columns, rows, opts) {
            var html = '';
            for (var i = 0, length = rows.length - 1; i <= length; i++) {
                html += buildRowHtml(columns, rows[i], opts, length === i);
            }
            return html;
        }

        function buildRowCss(columns, row, opts, isLastRow) {
            var rowCssClass = [settings.cssClass.row, row.calcIndex & 1 === 1 ? settings.cssClass.rowEven : settings.cssClass.rowOdd];

            if (row.rowCssClass) rowCssClass.push(row.rowCssClass);

            return self.onRowCss.notify(rowCssClass, { columns: columns, row: row, opts: opts, isLastRow: isLastRow }).join(" ");
        }

        function buildRowHtml(columns, row, opts, isLastRow) {
            var html = "<tr class='" + buildRowCss(columns, row, opts, isLastRow) + "'>";
            for (var i = 0, length = columns.length - 1; i <= length; i++) {
                html += buildCellHtml(columns[i], row, opts, length === i, isLastRow);
            }

            if (opts.virtualColumnWidth >= 0 && settings.showLastColumn === true) {
                html += buildLastCellHtml(columns[i - 1], opts, isLastRow);
            }

            return html + '</tr>';
        }

        function buildCellCss(column, row, opts, isLastColumn, isLastRow) {
            var cellCssClass = [settings.cssClass.cell];
            if (column.cellCssClass) {
                cellCssClass.push(column.cellCssClass);
            }

            if (isLastColumn && opts.hideColumnBorder) {
                cellCssClass.push(settings.cssClass.cellColumnLast);
            }

            if (isLastRow && opts.hideRowBorder) {
                cellCssClass.push(settings.cssClass.cellRowLast);
            }

            if (row.cellCssClass && column.field in row.cellCssClass) {
                cellCssClass.push(row.cellCssClass[column.field]);
            }

            return self.onCellCss.notify(cellCssClass, { column: column, row: row, opts: opts, isLastColumn: isLastColumn, isLastRow: isLastRow }).join(" ");
        }

        function buildCellHtml(column, row, opts, isLastColumn, isLastRow) {
            return "<td height='" + row.height + "' class='" + buildCellCss(column, row, opts, isLastColumn, isLastRow) + "'>" + buildCellContentHtml(column, row) + "</td>";
        }

        function buildLastCellHtml(column, opts, isLastRow) {
            var cssClass = settings.cssClass.cell + ' ' + settings.cssClass.cellColumnLast;
            if (isLastRow && opts.hideRowBorder) cssClass += ' ' + settings.cssClass.cellRowLast;
            return "<td class='" + cssClass + "'></td>";
        }

        /*
         * Cell content
         */
        function buildCellContentHtml(column, row) {
            var value = "";

            if (column.field in row.item && (row.editMode === false || column.editMode === false)) {
                if (column.formatter) {
                    value = SmallGrid.Cell.Formatter[column.formatter](row.item[column.field], column, row, settings);
                } else {
                    value = row.item[column.field];
                }
            }
            return value;
        }

        SmallGrid.Dom.extend(this, {
            "buildCellContentHtml": buildCellContentHtml,
            "buildHeaderCellContentHtml": buildHeaderCellContentHtml,
            "buildColsHtml": buildColsHtml,
            "buildHeaderColumnsHtml": buildHeaderColumnsHtml,
            "buildRowsHtml": buildRowsHtml,
            "buildViewPortElements": buildViewPortElements,

            "onHeaderColumnCss": SmallGrid.Callback.Create(),
            "onRowCss": SmallGrid.Callback.Create(),
            "onCellCss": SmallGrid.Callback.Create()
        });
    }

    function Create(settings) {
        if (settings instanceof Object === false) {
            throw new TypeError("Settings is not defined");
        }

        return new Builder(settings);
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "View": {
            "Model": {
                "Model": ViewModel,
                "Create": CreateModel
            }
        }
    });

    function ViewModel(rowsModel, columnsModel, rowsRequest, columnsRequest, settings) {
        var self = this,
            rowsTotal = { count: 0, height: 0 },
            columnsTotal = { count: 0, width: 0 };

        var rowsCache = [],
            columnsCache = [];

        var cachedRange = {
            minTop: undefined,
            maxTop: undefined,
            minLeft: undefined,
            maxLeft: undefined,
            width: undefined,
            height: undefined
        };

        var rowFilters = [],
            rowSorters = [],
            newRowSorters = [];

        /*
         * Init && destroy
         */
        function init() {
            rowsModel.onChange.subscribe(handleRowsChange);
            columnsModel.onChange.subscribe(handleColumnsChange);

            self.onInitialize.notify({});
            return self;
        }

        function destroy() {
            rowsModel.onChange.unsubscribe(handleRowsChange);
            columnsModel.onChange.unsubscribe(handleColumnsChange);
            rowFilters = [];
            rowSorters = [];
            newRowSorters = [];
            rowsCache = undefined;
            columnsCache = undefined;
        }

        /*
         * Handlers
         */
        function handleColumnsChange(evt) {
            updateCacheWidth();
            if (evt.data) {
                var stackedIds = [];
                for (var i = 0; i < evt.data.length; i++) {
                    if (evt.data[i].id) {
                        stackedIds.push(evt.data[i].id);
                    }
                }
                self.onColumnsChange.notify({ "ids": stackedIds });

            } else if (evt.id) {
                self.onColumnsChange.notify({ "ids": [evt.id] });
            }
        }

        function handleRowsChange(evt) {
            newRowSorters = rowSorters.slice();
            updateCacheHeight();
            if (evt.data) {
                var stackedIds = [];
                for (var i = 0; i < evt.data.length; i++) {
                    if (evt.data[i].id) {
                        stackedIds.push(evt.data[i].id);
                    }
                }
                self.onRowsChange.notify({ "ids": stackedIds });

            } else if (evt.id) {
                self.onRowsChange.notify({ "ids": [evt.id] });
            }
        }

        /*
         * Cached row and column helpers
         */
        function getRows() {
            return rowsCache;
        }
        function getColumns() {
            return columnsCache;
        }

        function getRowByIndex(idx) {
            return rowsCache[idx];
        }

        function getColumnByIndex(idx) {
            return columnsCache[idx];
        }

        function getRowIndexById(id) {
            for (var i = 0; i < rowsCache.length; i++) {
                if (rowsCache[i].id === id) {
                    return i;
                }
            }
            return -1;
        }

        function getColumnIndexById(id) {
            for (var i = 0; i < columnsCache.length; i++) {
                if (columnsCache[i].id === id) {
                    return i;
                }
            }
            return -1;
        }

        function getRowById(id) {
            for (var i = 0; i < rowsCache.length; i++) {
                if (rowsCache[i].id === id) {
                    return rowsCache[i];
                }
            }
        }

        function getColumnById(id) {
            for (var i = 0; i < columnsCache.length; i++) {
                if (columnsCache[i].id === id) {
                    return columnsCache[i];
                }
            }
        }

        function getRowsTotal() {
            return rowsTotal;
        }

        function getColumnsTotal() {
            return columnsTotal;
        }

        /*
         * Row filters part
         */
        function getFilters() {
            return rowFilters;
        }

        function setFilter(filterObj) {
            if (filterObj instanceof SmallGrid.Query.Filter) {
                for (var i = 0; i < rowFilters.length; i++) {
                    if (rowFilters[i].getId() === filterObj.getId()) {
                        break;
                    }
                }
                rowFilters[i] = filterObj;
                updateCacheHeight();
                self.onRowsChange.notify();
            }
        }

        function clearFilterByField(field) {
            for (var i = 0; i < rowFilters.length; i++) {
                if (rowFilters[i].getField() === field) {
                    rowFilters.splice(i, 1);
                    updateCacheHeight();
                    self.onRowsChange.notify();
                    break;
                }
            }
        }

        function clearFilterById(id) {
            for (var i = 0; i < rowFilters.length; i++) {
                if (rowFilters[i].getId() === id) {
                    rowFilters.splice(i, 1);
                    updateCacheHeight();
                    self.onRowsChange.notify();
                    break;
                }
            }
        }

        function clearFilters() {
            rowFilters = [];
            updateCacheHeight();
            self.onRowsChange.notify();
        }

        /* 
         * Row sorters part
         */
        function getSorters() {
            return rowSorters;
        }

        function setSorter(sorterObj) {
            if (sorterObj instanceof SmallGrid.Query.Sorter) {
                rowSorters = [sorterObj];
                newRowSorters = rowSorters.slice();
                updateCacheHeight();
                self.onRowsChange.notify();
            }
        }

        function clearSorterById(id) {
            for (var i = 0; i < rowSorters.length; i++) {
                if (rowSorters[i].getId() === id) {
                    rowSorters.splice(i, 1);
                    newRowSorters = rowSorters.slice();
                    updateCacheHeight();
                    self.onRowsChange.notify();
                    break;
                }
            }
        }

        function clearSorterByField(field) {
            for (var i = 0; i < rowSorters.length; i++) {
                if (rowSorters[i].getField() === field) {
                    rowSorters.splice(i, 1);
                    newRowSorters = rowSorters.slice();
                    updateCacheHeight();
                    self.onRowsChange.notify();
                    break;
                }
            }
        }

        function clearSorters() {
            rowSorters = [];
            newRowSorters = [];
            updateCacheHeight();
            self.onRowsChange.notify();
        }

        /*
         * Data calculations
         */
        function requestRowsCallback(callback) {
            return rowsRequest.getRowsCallback(callback, rowFilters);
        }

        function getRowsHeight(cellOuterSize) {
            rowsTotal = rowsRequest.getRowsTotal(cellOuterSize.height, rowFilters);
            return rowsTotal.height;
        }

        function getColumnsWidth(cellOuterSize) {
            columnsTotal = columnsRequest.getColumnsTotal(cellOuterSize.width);
            return columnsTotal.width;
        }

        // The cached rows and columns fill only the size they were requested for.
        function requestDataFromRange(point, size, outerSize, scrollSize, allowCache) {
            var rowsCached = (cachedRange.minTop <= point.top && point.top <= cachedRange.maxTop + scrollSize.height && cachedRange.height === size.height) & allowCache;
            var columnsCached = (cachedRange.minLeft <= point.left && point.left <= cachedRange.maxLeft + scrollSize.width && cachedRange.width === size.width) & allowCache;

            if (rowsCached === 0) {
                rowsCache = rowsRequest.getRowsInRange(point.top, size.height, outerSize.height, newRowSorters, rowFilters);
                newRowSorters = [];
                updateCacheHeight(rowsCache, size, outerSize);
                self.onCacheRowsChange.notify({});
            }

            if (columnsCached === 0) {
                columnsCache = columnsRequest.getColumnsInRange(point.left, size.width, outerSize.width);
                updateCacheWidth(columnsCache, size, outerSize);
                self.onCacheColumnsChange.notify({});
            }

            return {
                isCached: rowsCached && columnsCached,
                rows: rowsCache,
                columns: columnsCache
            };
        }

        /*
         * Cache range
         */
        function updateCacheWidth(columns, size, outerSize) {
            if (columns && columns.length) {
                cachedRange.minLeft = columns[0].calcWidth - columns[0].width - outerSize.width;
                cachedRange.maxLeft = columns[(columns.length - 1)].calcWidth > size.width ? columns[(columns.length - 1)].calcWidth - size.width : size.width;
                cachedRange.width = size.width;
            } else {
                cachedRange.minLeft = undefined;
                cachedRange.maxLeft = undefined;
            }
        }

        function updateCacheHeight(rows, size, outerSize) {
            if (rows && rows.length) {
                cachedRange.minTop = rows[0].calcHeight - rows[0].height - outerSize.height;
                cachedRange.maxTop = rows[(rows.length - 1)].calcHeight > size.height ? rows[(rows.length - 1)].calcHeight - size.height : size.height;
                cachedRange.height = size.height;
            } else {
                cachedRange.minTop = undefined;
                cachedRange.maxTop = undefined;
            }
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,

            "getRowsTotal": getRowsTotal,
            "getColumnsTotal": getColumnsTotal,

            "requestRowsCallback": requestRowsCallback,
            "requestDataFromRange": requestDataFromRange,

            "clearFilterByField": clearFilterByField,
            "clearFilterById": clearFilterById,
            "clearFilters": clearFilters,
            "clearSorterByField": clearSorterByField,
            "clearSorterById": clearSorterById,
            "clearSorters": clearSorters,
            "getFilters": getFilters,
            "getSorters": getSorters,
            "setFilter": setFilter,
            "setSorter": setSorter,

            "getColumnById": getColumnById,
            "getColumnByIndex": getColumnByIndex,
            "getColumnIndexById": getColumnIndexById,
            "getColumns": getColumns,
            "getColumnsWidth": getColumnsWidth,
            "getRowById": getRowById,
            "getRowByIndex": getRowByIndex,
            "getRowIndexById": getRowIndexById,
            "getRows": getRows,
            "getRowsHeight": getRowsHeight,

            "onInitialize": SmallGrid.Callback.Create(),
            "onDestroy": SmallGrid.Callback.Create(),

            "onColumnsChange": SmallGrid.Callback.Create(),
            "onRowsChange": SmallGrid.Callback.Create(),
            "onCacheColumnsChange": SmallGrid.Callback.Create(),
            "onCacheRowsChange": SmallGrid.Callback.Create()
        });
    }

    function CreateModel(rowsModel, columnsModel, settings, autoInit) {
        if (settings instanceof Object === false) {
            throw new TypeError("Settings is not defined");
        }

        if (rowsModel instanceof SmallGrid.Row.Model === false) {
            throw new TypeError("Rows model is not defined.");
        }

        if (columnsModel instanceof SmallGrid.Column.Model === false) {
            throw new TypeError("Column model is not defined.");
        }

        var rowsRequest = new SmallGrid.Query.Row.Create(rowsModel);
        var columnsRequest = new SmallGrid.Query.Column.Create(columnsModel);
        var viewModel = new ViewModel(rowsModel, columnsModel, rowsRequest, columnsRequest, settings);

        if (autoInit !== false) viewModel.init();

        return viewModel;
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "View": {
            "Create": CreateView,
            "View": ViewData
        }
    });

    function ViewData(container, viewModel, builder, settings) {
        var self = this,
            contentSize =
            {
                width: 0,
                height: 0
            },
            modelSize = {
                rowsHeight: 0,
                columnsWidth: 0
            },
            el = {},
            handlers = [],
            requestDataCounter = null,
            requestRenderTimer = null,
            renderDelayTimer = null,
            scrollVisibility =
            {
                horisontal: false,
                vertical: false
            },
            suspendRequests = [],
            suspendScrollEvent = false,
            suspendRenderRequests = 0,
            isMeasuredHidden = false;

        el = builder.buildViewPortElements(container);
        SmallGrid.Dom.empty(el.container);
        SmallGrid.Dom.toggleClass(el.container, settings.uid, true);
        el.container.appendChild(el.viewport);

        /*
         * Init and destroy
         */
        function init() {
            var request = suspendRender();

            //bind events
            handlers.push(
                SmallGrid.Handler.Container.Create(el.container, {
                    "handleResize": handleContainerResize
                }),
                SmallGrid.Handler.Resize.Create(el.header, {
                    "handleResize": handleHeaderResize,
                    "handleResizeStart": handleHeaderResizeStart,
                    "handleResizeStop": handleHeaderResizeStop,
                    "handlerIdentifier": "." + settings.cssClass.headerResizeHandle
                }),
                SmallGrid.Handler.Click.Create(el.header, {
                    "handleClick": handleHeaderClick,
                    "handleDblClick": handleHeaderDblClick,
                    "handleContextMenu": handleHeaderContextMenu
                }),
                SmallGrid.Handler.Click.Create(el.content, {
                    "handleClick": handleCellClick,
                    "handleDblClick": handleCellDblClick,
                    "handleContextMenu": handleCellContextMenu,
                    "handleKeyDown": handleCellKeyDown
                }),
                SmallGrid.Handler.Scroll.Create(el.content, {
                    "handleScrollStart": handleScrollStart,
                    "handleScrollStop": handleScrollStop,
                    "handleScroll": handleScroll,
                    "handleMouseWheelStart": handleMouseWheelStart,
                    "handleMouseWheelStop": handleMouseWheelStop,
                    "handleMouseWheel": handleMouseWheel
                })
            );

            var sharedHandler = SmallGrid.Handler.Shared.GetInstance();
            sharedHandler.onClick.subscribe(handleDocumentClick);
            sharedHandler.onResize.subscribe(handleDocumentResize);
            sharedHandler.onContextMenu.subscribe(handleDocumentContextMenu);

            viewModel.onRowsChange.subscribe(handleRowsChange);
            viewModel.onColumnsChange.subscribe(handleColumnsChange);
            viewModel.onInitialize.subscribe(handleModelInit);

            resumeRender(request);

            return self;
        }

        function destroy() {
            suspendRender();

            clearTimeout(requestRenderTimer);
            clearTimeout(renderDelayTimer);

            viewModel.onRowsChange.unsubscribe(handleRowsChange);
            viewModel.onColumnsChange.unsubscribe(handleColumnsChange);
            viewModel.onInitialize.unsubscribe(handleModelInit);

            var sharedHandler = SmallGrid.Handler.Shared.GetInstance();
            sharedHandler.onClick.unsubscribe(handleDocumentClick);
            sharedHandler.onResize.unsubscribe(handleDocumentResize);
            sharedHandler.onContextMenu.unsubscribe(handleDocumentContextMenu);

            if (el.container) {
                for (var i = 0; i < handlers.length; i++) {
                    handlers[i].destroy();
                    handlers[i] = undefined;
                }

                SmallGrid.Dom.toggleClass(el.container, settings.uid, false);
                delete el.container;
            }

            var elKeys = Object.keys(el);
            for (var idx = 0; idx < elKeys.length; idx++) {
                SmallGrid.Dom.remove(el[elKeys[idx]]);
                delete el[elKeys[idx]];
            }

            SmallGrid.Dom.empty(container);
        }

        function handleModelInit() {
            var request = suspendRender();
            resize();
            renderView();
            resumeRender(request);

            self.onInitialize.notify({});
        }

        /*
         * Other
         */
        function getContentSize() {
            return contentSize;
        }

        function getBuilder() {
            return builder;
        }
        /* 
         * Scroll
         */
        function isHorisontalScrollVisible() {
            return scrollVisibility.horisontal;
        }

        function isVerticalScrollVisible() {
            return scrollVisibility.vertical;
        }

        /*
         * Nodes
         */
        function getNode(name) {
            if (el[name]) return el[name];
        }

        /*
         * Column func
         */
        function isColumnVisible(columnId) {
            var column = viewModel.getColumnById(columnId);
            if (column) {
                return column.calcWidth - column.width - settings.cellOuterSize.width >= el.content.scrollLeft && column.calcWidth < contentSize.width + el.content.scrollLeft;
            }
            return false;
        }

        /* 
         * Column func
         */
        function getColumnNodeByIndex(columnIndex) {
            if (el.headerTbody.rows[0]) {
                return el.headerTbody.rows[0].cells[columnIndex];
            }
        }

        function getColumnNodeById(columnId) {
            var columnIndex = viewModel.getColumnIndexById(columnId);
            if (columnIndex !== -1) {
                return getColumnNodeByIndex(columnIndex);
            }
        }

        /*
         * Row func
         */
        function isRowVisible(rowId) {
            var row = viewModel.getRowById(rowId);
            if (row) {
                return row.calcHeight - row.height - settings.cellOuterSize.height >= el.content.scrollTop && row.calcHeight + row.height + settings.cellOuterSize.height < contentSize.height + el.content.scrollTop;

            }
            return false;
        }

        function getRowNodeByIndex(rowIndex) {
            return el.contentTbody.rows[rowIndex];
        }

        function getRowNodeById(rowId) {
            var rowIndex = viewModel.getRowIndexById(rowId);
            if (rowIndex !== -1) {
                return getRowNodeByIndex(rowIndex);
            }
        }

        /*
         * Cell func
         */
        function isCellVisible(columnId, rowId) {
            return isColumnVisible(columnId) && isRowVisible(rowId);
        }

        function getCellNodeByIndex(columnIndex, rowIndex) {
            if (el.contentTbody.rows[rowIndex] && el.contentTbody.rows[rowIndex].cells[columnIndex]) {
                return el.contentTbody.rows[rowIndex].cells[columnIndex];
            }
        }

        function getCellNodeById(columnId, rowId) {
            var rowIndex = viewModel.getRowIndexById(rowId);
            var columnIndex = viewModel.getColumnIndexById(columnId);
            if (rowIndex !== -1 && columnIndex !== -1) {
                return getCellNodeByIndex(columnIndex, rowIndex);
            }
        }

        /*
         * Render
         */
        function render() {
            suspendRenderRequests++;
            renderRequests();
            return self;
        }

        function renderRequests() {
            if (suspendRenderRequests > 0) {
                if (requestDataCounter !== null || isSuspended() === true) {
                    clearTimeout(requestRenderTimer);
                    requestRenderTimer = setTimeout(render, 187);
                } else {
                    requestDataCounter++;
                    clearTimeout(requestRenderTimer);
                    renderView();
                    if (settings.renderDelay) {
                        renderDelayTimer = setTimeout(function () {
                            requestDataCounter = null;
                        }, settings.renderDelay);
                    } else {
                        requestDataCounter = null;
                    }
                }
            }
            return self;
        }

        function renderView() {

            var request = suspendRender();

            suspendRenderRequests = 0;

            var heightRatio = 1;
            if (modelSize.rowsHeight >= settings.maxSupportedCssHeight) {
                var contentSizeHeight = contentSize.height + (scrollVisibility.horisontal ? settings.scrollbarDimensions.height : 0);
                heightRatio = (modelSize.rowsHeight - contentSizeHeight) / (settings.maxSupportedCssHeight - contentSizeHeight);
            }

            var result = viewModel.requestDataFromRange(
                {
                    top: el.content.scrollTop * heightRatio,
                    left: el.content.scrollLeft
                },
                contentSize,
                settings.cellOuterSize,
                {
                    width: scrollVisibility.vertical ? settings.scrollbarDimensions.width : 0,
                    height: scrollVisibility.horisontal ? settings.scrollbarDimensions.height : 0
                },
                heightRatio === 1
            );

            if (result.isCached === 0) {
                if (result.columns.length > 0) {
                    SmallGrid.Dom.setStyles(el.headerTable, {
                        'left': result.columns[0].calcWidth - result.columns[0].width - settings.cellOuterSize.width
                    });

                    if (result.rows.length > 0) {
                        SmallGrid.Dom.setStyles(el.contentTable, {
                            'top': result.rows[0].calcHeight - result.rows[0].height - settings.cellOuterSize.height - el.content.scrollTop * heightRatio + el.content.scrollTop,
                            'left': result.columns[0].calcWidth - result.columns[0].width - settings.cellOuterSize.width
                        });
                    }

                    var lastColumn = result.columns[result.columns.length - 1];

                    var opts = {
                        hideRowBorder: scrollVisibility.horisontal === false && scrollVisibility.vertical === true,
                        hideColumnBorder: scrollVisibility.vertical === false && contentSize.width <= lastColumn.calcWidth,
                        virtualColumnWidth: settings.showLastColumn === true && contentSize.width >= lastColumn.calcWidth ? contentSize.width - lastColumn.calcWidth : 0
                    };

                    renderViewHtml(
                        builder.buildHeaderColumnsHtml(result.columns, opts),
                        builder.buildColsHtml(result.columns, opts),
                        builder.buildRowsHtml(result.columns, result.rows, opts)
                    );

                } else {
                    renderViewHtml("", "", "");
                }
            }

            resumeRender(request);
        }

        function renderViewHtml(columnsHtml, colsHtml, rowsHtml) {
            self.onBeforeRowsRendered.notify({});

            var contentTbody = el.contentTbody.cloneNode(false);
            var headerTbody = el.headerTbody.cloneNode(false);
            var headerCol = el.headerCol.cloneNode(false);
            var contentCol = el.contentCol.cloneNode(false);

            headerCol.innerHTML = contentCol.innerHTML = colsHtml;
            contentTbody.innerHTML = rowsHtml;
            headerTbody.innerHTML = columnsHtml;

            if (el.contentCol.innerHTML !== contentCol.innerHTML) {
                el.contentTable.replaceChild(contentCol, el.contentCol);
                el.contentCol = contentCol;
            }

            if (el.contentTbody.innerHTML !== contentTbody.innerHTML) {
                el.contentTable.replaceChild(contentTbody, el.contentTbody);
                el.contentTbody = contentTbody;
            }

            if (el.headerCol.innerHTML !== headerCol.innerHTML) {
                el.headerTable.replaceChild(headerCol, el.headerCol);
                el.headerCol = headerCol;
            }

            if (el.headerTbody.innerHTML !== headerTbody.innerHTML) {
                el.headerTable.replaceChild(headerTbody, el.headerTbody);
                el.headerTbody = headerTbody;
            }

            self.onAfterRowsRendered.notify({});
        }

        function isSuspended() {
            return suspendRequests.length > 0;
        }

        function suspendRender(callback) {
            var id = SmallGrid.Utils.createGuid();
            suspendRequests.push(id);
            if (callback) {
                callback();
                return resumeRender(id);
            }
            return id;
        }

        function resumeRender(value) {
            for (var i = 0; i < suspendRequests.length; i++) {
                if (suspendRequests[i] === value) {
                    suspendRequests.splice(i, 1);
                    return true;
                }
            }
            return false;
        }

        /*
         * Event funcs
         */
        function getColumnEvent(evt) {
            var column = viewModel.getColumnByIndex(evt.cellIndex);
            if (column) {
                evt.type = evt.event.target.getAttribute("data-click-type") || "";
                evt.column = column;
                return evt;
            }
        }

        function getCellEvent(evt) {
            var column = viewModel.getColumnByIndex(evt.cellIndex);
            var row = viewModel.getRowByIndex(evt.rowIndex);
            if (column && column.field.length > 0 && row && column.field in row.item) {
                evt.row = row;
                evt.column = column;
                return evt;
            }
        }

        function notifyEvent(evt, handlerName) {
            self[handlerName].notify(evt);
        }

        /*
         * Resize 
         */
        // True for display: none on the container or its parent and for a container outside of the document.
        function isContainerHidden() {
            return el.container.getClientRects().length === 0;
        }

        // Only the size measured while the container was hidden is wrong, other changes are up to the page.
        function handleContainerResize() {
            if (isMeasuredHidden && isContainerHidden() === false) {
                suspendRender(function () {
                    resize();
                    renderView();
                });
            }
        }

        function resize() {
            isMeasuredHidden = isContainerHidden();
            contentSize.width = SmallGrid.Dom.contentWidth(el.container);
            contentSize.height = Math.max(SmallGrid.Dom.contentHeight(el.container) - settings.header.height - settings.cellOuterSize.height, 0);

            if (contentSize.height) SmallGrid.Dom.setStyles(el.content, { height: contentSize.height });

            modelSize.rowsHeight = viewModel.getRowsHeight(settings.cellOuterSize);
            modelSize.columnsWidth = viewModel.getColumnsWidth(settings.cellOuterSize);
            applyModelChange(true);

            self.onViewResized.notify({});

            return self;
        }

        /*
         * Data handlers
         */
        function getScrollVisibility(modelSize, contentSize, scrollbarDimensions) {
            var visibility = {
                vertical: false,
                horisontal: false
            };

            if (modelSize.columnsWidth > contentSize.width) {
                visibility.vertical = modelSize.rowsHeight + scrollbarDimensions.height > contentSize.height;
                visibility.horisontal = true;
            } else if (modelSize.rowsHeight > contentSize.height) {
                visibility.horisontal = modelSize.columnsWidth + scrollbarDimensions.width > contentSize.width;
                visibility.vertical = true;
            }

            return visibility;
        }

        function applyModelChange(isResized) {

            var visibility = scrollVisibility;
            scrollVisibility = getScrollVisibility(modelSize, contentSize, settings.scrollbarDimensions);
            if (scrollVisibility.vertical !== visibility.vertical || scrollVisibility.horisontal !== visibility.horisontal || isResized) {
                //force chrome hide scrolls
                SmallGrid.Dom.setStyles(el.content, { 'overflow': scrollVisibility.vertical || scrollVisibility.horisontal ? 'auto' : 'hidden' });

                //for rigth corner in the header
                SmallGrid.Dom.setStyles(el.header, {
                    'width': scrollVisibility.vertical ? contentSize.width - settings.scrollbarDimensions.width : contentSize.width
                });

                self.onViewScrollChange.notify({});
            }

            var width = Math.max(
                modelSize.columnsWidth,
                scrollVisibility.vertical ? contentSize.width - settings.scrollbarDimensions.width : contentSize.width
            );

            var height = modelSize.columnsWidth ? Math.min(modelSize.rowsHeight, settings.maxSupportedCssHeight) : 0;

            SmallGrid.Dom.setStyles(el.headerWrap, {
                'width': width
            });

            SmallGrid.Dom.setStyles(el.contentWrap, {
                'width': width,
                'height': height
            });
        }


        function handleRowsChange() {
            modelSize.rowsHeight = viewModel.getRowsHeight(settings.cellOuterSize);
            applyModelChange();
            render();
        }

        function handleColumnsChange() {
            modelSize.columnsWidth = viewModel.getColumnsWidth(settings.cellOuterSize);
            applyModelChange();
            render();
        }

        /*
         * Handle cell events
         */
        function handleCellClick(evt) {
            var cellEvent = getCellEvent(evt);
            if (cellEvent) {
                notifyEvent(cellEvent, "onCellClick");
            }
        }

        function handleCellDblClick(evt) {
            var cellEvent = getCellEvent(evt);
            if (cellEvent) {
                notifyEvent(cellEvent, "onCellDblClick");
            }
        }

        function handleCellContextMenu(evt) {
            var cellEvent = getCellEvent(evt);
            if (cellEvent) {
                notifyEvent(cellEvent, "onCellContextMenu");
            }
        }

        function handleCellKeyDown(evt) {
            var cellEvent = getCellEvent(evt);
            if (cellEvent) {
                notifyEvent(cellEvent, "onCellKeyDown");
            }
        }

        /*
         * Handle resize events
         */
        function handleHeaderResize(evt) {
            notifyEvent(evt, "onColumnResize");
        }

        function handleHeaderResizeStart(evt) {
            suspendScrollEvent = true;
            notifyEvent(evt, "onColumnResizeStart");
        }

        function handleHeaderResizeStop(evt) {
            suspendScrollEvent = false;
            notifyEvent(evt, "onColumnResizeStop");
        }

        /*
         * Handle mouse wheel
         */
        function handleMouseWheelStart(evt) {
            notifyEvent(evt, "onMouseWheelStart");
        }

        function handleMouseWheelStop(evt) {
            notifyEvent(evt, "onMouseWheelStop");
        }

        function handleMouseWheel(evt) {
            notifyEvent(evt, "onMouseWheel");
        }

        /*
         * Handle scroll
         */
        function handleScrollStart(evt) {
            if (suspendScrollEvent === false) {
                notifyEvent(evt, "onScrollStart");
            }
        }

        function handleScrollStop(evt) {
            if (suspendScrollEvent === false) {
                notifyEvent(evt, "onScrollStop");
            }
        }

        function handleScroll(evt) {
            if (suspendScrollEvent === false) {
                el.header.scrollLeft = el.content.scrollLeft;
                render();
                notifyEvent(evt, "onScroll");
            }
        }

        /*
         * Handle document events
         */
        function handleDocumentResize(evt) {
            suspendRender(function () {
                notifyEvent(evt, "onDocumentResize");
                resize();
                renderView();
            });
        }

        function handleDocumentContextMenu(evt) {
            notifyEvent(evt, "onDocumentContextMenu");
        }

        function handleDocumentClick(evt) {
            notifyEvent(evt, "onDocumentClick");
        }

        /*
         * Handle header events
         */
        function handleHeaderClick(evt) {
            var columnEvent = getColumnEvent(evt);
            if (columnEvent) {
                notifyEvent(columnEvent, "onHeaderClick");
            }
        }

        function handleHeaderContextMenu(evt) {
            var columnEvent = getColumnEvent(evt);
            if (columnEvent) {
                notifyEvent(columnEvent, "onHeaderContextMenu");
            }
        }

        function handleHeaderDblClick(evt) {
            var columnEvent = getColumnEvent(evt);
            if (columnEvent) {
                notifyEvent(columnEvent, "onHeaderDblClick");
            }
        }



        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,

            "getBuilder": getBuilder,
            "getContentSize": getContentSize,

            "getCellNodeById": getCellNodeById,
            "getCellNodeByIndex": getCellNodeByIndex,
            "getNode": getNode,
            "getRowNodeById": getRowNodeById,
            "getRowNodeByIndex": getRowNodeByIndex,
            "getColumnNodeById": getColumnNodeById,
            "getColumnNodeByIndex": getColumnNodeByIndex,
            "isCellVisible": isCellVisible,
            "isColumnVisible": isColumnVisible,
            "isHorisontalScrollVisible": isHorisontalScrollVisible,
            "isRowVisible": isRowVisible,
            "isSuspended": isSuspended,
            "isVerticalScrollVisible": isVerticalScrollVisible,
            "render": render,
            "resize": resize,

            "resumeRender": resumeRender,
            "suspendRender": suspendRender,

            "onViewResized": SmallGrid.Event.Create(),
            "onViewScrollChange": SmallGrid.Event.Create(),

            "onScroll": SmallGrid.Event.Create(),
            "onScrollStart": SmallGrid.Event.Create(),
            "onScrollStop": SmallGrid.Event.Create(),

            "onMouseWheel": SmallGrid.Event.Create(),
            "onMouseWheelStart": SmallGrid.Event.Create(),
            "onMouseWheelStop": SmallGrid.Event.Create(),

            "onDocumentClick": SmallGrid.Event.Create(),
            "onDocumentResize": SmallGrid.Event.Create(),
            "onDocumentContextMenu": SmallGrid.Event.Create(),

            "onHeaderClick": SmallGrid.Event.Create(),
            "onHeaderContextMenu": SmallGrid.Event.Create(),
            "onHeaderDblClick": SmallGrid.Event.Create(),

            "onCellClick": SmallGrid.Event.Create(),
            "onCellContextMenu": SmallGrid.Event.Create(),
            "onCellDblClick": SmallGrid.Event.Create(),
            "onCellKeyDown": SmallGrid.Event.Create(),

            "onColumnResize": SmallGrid.Event.Create(),
            "onColumnResizeStart": SmallGrid.Event.Create(),
            "onColumnResizeStop": SmallGrid.Event.Create(),

            "onAfterRowsRendered": SmallGrid.Event.Create(),
            "onBeforeRowsRendered": SmallGrid.Event.Create(),

            "onInitialize": SmallGrid.Callback.Create(),
            "onDestroy": SmallGrid.Callback.Create()
        });
    }


    function CreateView(container, viewModel, settings, autoInit) {
        var element = SmallGrid.Dom.toElement(container);

        if (viewModel instanceof SmallGrid.View.Model.Model === false) {
            throw new TypeError("View model is not defined.");
        }

        if (settings instanceof Object === false) {
            throw new TypeError("Settings is not defined");
        }

        var builder = SmallGrid.View.Builder.Create(settings);
        var view = new ViewData(element, viewModel, builder, settings);

        if (autoInit !== false) view.init();

        return view;
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "View": {
            "Window": {
                "Create": Create,
                "Manager": Manager
            }
        }
    });

    function Manager(view, settings) {
        var self = this;
        var cache = [];

        function createWindow(id, content, opts) {
            if (isWindow(id) === false) {
                cache.push({ id: id, opts: opts || {} });

                var windowContainer = SmallGrid.Dom.create("div", "grid-window grid-window-" + id);
                var contentElement = getContentElement(content);
                if (contentElement) {
                    windowContainer.appendChild(contentElement);
                }
                view.getNode('container').appendChild(windowContainer);
                SmallGrid.Dom.hide(windowContainer);
            }
            return self;
        }

        // The content is an element or a jQuery object; anything else is ignored.
        function getContentElement(content) {
            if (!content) {
                return null;
            }
            if (content.nodeType) {
                return content;
            }
            return content.length ? SmallGrid.Dom.toElement(content) : null;
        }

        // Direct children of the container only, like children() used to look for them.
        function findWindows(className) {
            var result = [];
            var container = view.getNode('container');

            if (container) {
                for (var child = container.firstElementChild; child; child = child.nextElementSibling) {
                    if (child.classList.contains(className)) {
                        result.push(child);
                    }
                }
            }
            return result;
        }

        function findWindow(id) {
            return findWindows("grid-window-" + id)[0] || null;
        }

        function isWindow(id) {
            for (var i = 0; i < cache.length; i++) {
                if (cache[i].id === id) {
                    return true;
                }
            }
            return false;
        }

        function getWindow(id) {
            for (var i = 0; i < cache.length; i++) {
                if (cache[i].id === id) {
                    return {
                        id: cache[i].id,
                        opts: cache[i].opts,
                        container: findWindow(id)
                    };
                }
            }
            return self;
        }

        function removeWindow(id) {
            for (var i = 0; i < cache.length; i++) {
                if (cache[i].id === id) {
                    cache.splice(i, 1);
                    var window = findWindow(id);
                    if (window) {
                        SmallGrid.Dom.remove(window);
                    }
                    break;
                }
            }
            return self;
        }

        function showWindowNearPosition(id, position, margin) {
            var containerMargin = margin || 0;
            var data = getWindow(id);
            if (data !== null) {
                SmallGrid.Dom.show(data.container);

                var gridContainer = view.getNode('container');

                var elementSize = {
                    width: SmallGrid.Dom.contentWidth(data.container),
                    height: SmallGrid.Dom.contentHeight(data.container)
                };

                var left = (elementSize.width + position.x > SmallGrid.Dom.contentWidth(gridContainer) && elementSize.width < position.x - SmallGrid.Dom.offset(gridContainer).left) ? position.x - elementSize.width + containerMargin : position.x - containerMargin;

                SmallGrid.Dom.setOffset(data.container, {
                    top: position.y - containerMargin,
                    left: left
                });
            }
            return self;
        }

        function showWindowNearTarget(id, target) {
            var data = getWindow(id);
            if (data !== null) {
                SmallGrid.Dom.show(data.container);

                var gridContainer = view.getNode('container');

                var elementSize = {
                    width: SmallGrid.Dom.contentWidth(data.container),
                    height: SmallGrid.Dom.contentHeight(data.container)
                };

                var targetElement = SmallGrid.Dom.toElement(target);
                var targetSizes = {
                    left: SmallGrid.Dom.offset(targetElement).left,
                    top: SmallGrid.Dom.offset(targetElement).top,
                    width: SmallGrid.Dom.contentWidth(targetElement),
                    height: SmallGrid.Dom.contentHeight(targetElement)
                };

                var left = (elementSize.width + targetSizes.left > SmallGrid.Dom.contentWidth(gridContainer) && elementSize.width < targetSizes.left - SmallGrid.Dom.offset(gridContainer).left) ? targetSizes.left + targetSizes.width - elementSize.width : targetSizes.left;

                SmallGrid.Dom.setOffset(data.container, {
                    top: targetSizes.top + targetSizes.height,
                    left: left
                });
            }
            return self;
        }

        function isVisible(id) {
            var element = findWindow(id);
            return element !== null && (element.offsetWidth > 0 || element.offsetHeight > 0);
        }

        function showWindow(id) {
            var element = findWindow(id);
            if (element) {
                SmallGrid.Dom.show(element);
            }
            return self;
        }

        function hideWindow(id) {
            var element = findWindow(id);
            if (element) {
                SmallGrid.Dom.hide(element);
            }
            return self;
        }

        function hideWindows() {
            var windows = findWindows("grid-window");
            for (var i = 0; i < windows.length; i++) {
                SmallGrid.Dom.hide(windows[i]);
            }
            return self;
        }

        function init() {
            view.onDocumentClick.subscribe(hideWindows);
            view.onColumnResizeStart.subscribe(hideWindows);
            return self;
        }

        function destroy() {
            view.onDocumentClick.unsubscribe(hideWindows);
            view.onColumnResizeStart.unsubscribe(hideWindows);
            cache = [];
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,

            "createWindow": createWindow,
            "showWindowNearPosition": showWindowNearPosition,
            "showWindowNearTarget": showWindowNearTarget,
            "getWindow": getWindow,
            "hideWindow": hideWindow,
            "hideWindows": hideWindows,
            "isWindow": isWindow,
            "isVisible": isVisible,
            "removeWindow": removeWindow,
            "showWindow": showWindow
        });
    }


    function Create(view, settings, autoInit) {
        if (view instanceof SmallGrid.View.View === false) {
            throw new TypeError("View is not defined");
        }

        if (settings instanceof Object === false) {
            throw new TypeError("Settings is not defined");
        }

        var windowManager = new SmallGrid.View.Window.Manager(view, settings);

        if (autoInit !== false) windowManager.init();

        return windowManager;
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Handler": {
            "Click": {
                "Create": Create,
                "Handler": ClickHandler
            }
        }
    });

    function ClickHandler(container, settings) {
        container.addEventListener("click", handleClick);
        container.addEventListener("mousedown", handleMouseDown);
        container.addEventListener("contextmenu", handleContextMenu);
        container.addEventListener("dblclick", handleDblClick);
        container.addEventListener("keydown", handleKeyDown);

        function getCellEvent(evt) {
            if (evt && evt.target) {
                var cellElement = evt.target.closest(settings.cellIdentifier);
                if (cellElement) {
                    var rowElement = cellElement.closest(settings.rowIdentifier);
                    if (rowElement) {
                        return {
                            cellIndex: SmallGrid.Dom.index(cellElement),
                            rowIndex: SmallGrid.Dom.index(rowElement),
                            event: evt
                        };
                    }
                }
            }
        }

        function handleMouseDown(evt) {
            if (evt.ctrlKey || evt.shiftKey) {
                document.getSelection().removeAllRanges();
                evt.preventDefault();
            }
        }

        function handleClick(evt) {
            var cellEvt = getCellEvent(evt);
            if (cellEvt && settings.handleClick) {
                settings.handleClick(cellEvt);
            }
        }

        function handleContextMenu(evt) {
            var cellEvt = getCellEvent(evt);
            if (cellEvt && settings.handleContextMenu) {
                settings.handleContextMenu(cellEvt);
            }
        }

        function handleDblClick(evt) {
            var cellEvt = getCellEvent(evt);
            if (cellEvt && settings.handleDblClick) {
                settings.handleDblClick(cellEvt);
            }
        }

        function handleKeyDown(evt) {
            var cellEvt = getCellEvent(evt);
            if (cellEvt && settings.handleKeyDown) {
                settings.handleKeyDown(cellEvt);
            }
        }

        function destroy() {
            container.removeEventListener("click", handleClick);
            container.removeEventListener("mousedown", handleMouseDown);
            container.removeEventListener("contextmenu", handleContextMenu);
            container.removeEventListener("dblclick", handleDblClick);
            container.removeEventListener("keydown", handleKeyDown);

            var settingsKeys = Object.keys(settings);
            for (var i = 0; i < settingsKeys.length; i++) {
                delete settings[settingsKeys[i]];
            }
        }

        SmallGrid.Dom.extend(this, {
            "destroy": destroy
        });
    }

    function Create(container, options) {
        var defaultSettings = {
            "rowIdentifier": "TR",
            "cellIdentifier": "TD",
            "handleClick": undefined,
            "handleDblClick": undefined,
            "handleContextMenu": undefined,
            "handleKeyDown": undefined
        };

        var settings = SmallGrid.Dom.extend({}, defaultSettings, options);

        return new ClickHandler(SmallGrid.Dom.toElement(container), settings);
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Handler": {
            "Container": {
                "Create": Create,
                "Handler": ContainerHandler
            }
        }
    });

    // Reports the changes of the container size, showing and hiding included. Does nothing in browsers without ResizeObserver.
    function ContainerHandler(container, settings) {
        var observer;

        if (typeof window.ResizeObserver === "function") {
            observer = new window.ResizeObserver(handleResize);
            observer.observe(container);
        }

        function handleResize() {
            if (settings.handleResize) {
                settings.handleResize();
            }
        }

        function destroy() {
            if (observer) {
                observer.disconnect();
                observer = undefined;
            }

            var settingsKeys = Object.keys(settings);
            for (var i = 0; i < settingsKeys.length; i++) {
                delete settings[settingsKeys[i]];
            }
        }

        SmallGrid.Dom.extend(this, {
            "destroy": destroy
        });
    }

    function Create(container, options) {
        var defaultSettings = {
            "handleResize": undefined
        };

        var settings = SmallGrid.Dom.extend({}, defaultSettings, options);

        return new ContainerHandler(SmallGrid.Dom.toElement(container), settings);
    }

})(window.SmallGrid = window.SmallGrid || {});
(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Handler": {
            "Resize": {
                "Create": Create,
                "Handler": ResizeHandler
            }
        }
    });

    function ResizeHandler(container, settings) {
        var cellElement, cellIndex, pageX, canBeMoved = false;

        container.addEventListener("mousedown", handleMouseDown);
        document.addEventListener("mousemove", handleMouseMove);
        document.addEventListener("mouseup", handleMouseUp);

        //only the handles inside of the container start the resize
        function handleMouseDown(evt) {
            for (var element = evt.target; element && element !== container; element = element.parentNode) {
                if (element.matches(settings.handlerIdentifier)) {
                    startResize(element, evt);
                }
            }
        }

        function startResize(handleElement, evt) {
            cellElement = handleElement.closest(settings.cellIdentifier);
            if (cellElement) {
                cellIndex = SmallGrid.Dom.index(cellElement);
                pageX = evt.pageX;
                settings.handleResizeStart({
                    cellElement: cellElement,
                    cellIndex: cellIndex,
                    event: evt
                });

                canBeMoved = true;
            }
        }

        function handleMouseMove(evt) {
            if (canBeMoved) {
                var newWidth = evt.pageX - SmallGrid.Dom.offset(cellElement).left;
                if (newWidth > 0) {
                    settings.handleResize({
                        cellElement: cellElement,
                        cellIndex: cellIndex,
                        xDelta: evt.pageX - pageX,
                        width: newWidth,
                        event: evt
                    });
                }
            }
        }

        function handleMouseUp(evt) {
            if (canBeMoved) {
                canBeMoved = false;

                settings.handleResizeStop({
                    cellElement: cellElement,
                    cellIndex: cellIndex,
                    event: evt
                });
            }
        }

        function destroy() {
            container.removeEventListener("mousedown", handleMouseDown);
            document.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseup", handleMouseUp);
            cellElement = undefined;

            var settingsKeys = Object.keys(settings);
            for (var i = 0; i < settingsKeys.length; i++) {
                delete settings[settingsKeys[i]];
            }
        }

        SmallGrid.Dom.extend(this, {
            "destroy": destroy
        });
    }

    function Create(container, options) {
        var defaultSettings = {
            "cellIdentifier": "TD",
            "handleResize": undefined,
            "handleResizeStart": undefined,
            "handleResizeStop": undefined,
            "handlerIdentifier": undefined
        };

        var settings = SmallGrid.Dom.extend({}, defaultSettings, options);

        return new ResizeHandler(SmallGrid.Dom.toElement(container), settings);
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Handler": {
            "Scroll": {
                "Create": Create,
                "Handler": ScrollHandler
            }
        }
    });

    function ScrollHandler(container, settings) {

        if (settings.resetTop) {
            container.scrollTop = 0;
        }
        if (settings.resetLeft) {
            container.scrollLeft = 0;
        }

        var scrollStopTimer, wheelStopTimer,
            isScrollMoved = false, isWheelMoved = false,
            lastScroll = {
                scrollTop: container.scrollTop,
                scrollLeft: container.scrollLeft
            };

        container.addEventListener("scroll", handleScroll);
        container.addEventListener("wheel", handleMouseWheel);

        function handleMouseWheel(evt) {
            clearTimeout(wheelStopTimer);

            if (isWheelMoved === false) {
                isWheelMoved = true;
                settings.handleMouseWheelStart({ event: evt });
            }

            settings.handleMouseWheel({ event: evt });

            wheelStopTimer = setTimeout(function () {
                settings.handleMouseWheelStop({ event: evt });
                isWheelMoved = false;
            }, settings.latency);

        }

        function handleScroll(evt) {
            var scroll = {
                scrollTop: container.scrollTop,
                scrollLeft: container.scrollLeft,
                topDelta: container.scrollTop - lastScroll.scrollTop,
                leftDelta: container.scrollLeft - lastScroll.scrollLeft,
                event: evt
            };

            clearTimeout(scrollStopTimer);

            if (isScrollMoved === false) {
                isScrollMoved = true;
                settings.handleScrollStart(scroll);
            }

            settings.handleScroll(scroll);

            scrollStopTimer = setTimeout(function () {
                settings.handleScrollStop(scroll);
                isScrollMoved = false;
            }, settings.latency);

            lastScroll = {
                scrollTop: scroll.scrollTop,
                scrollLeft: scroll.scrollLeft
            };
        }

        function destroy() {
            clearTimeout(scrollStopTimer);
            clearTimeout(wheelStopTimer);

            container.removeEventListener("scroll", handleScroll);
            container.removeEventListener("wheel", handleMouseWheel);

            var settingsKeys = Object.keys(settings);
            for (var i = 0; i < settingsKeys.length; i++) {
                delete settings[settingsKeys[i]];
            }
        }

        SmallGrid.Dom.extend(this, {
            "destroy": destroy
        });
    }

    function Create(container, options) {
        var defaultSettings = {
            "handleMouseWheel": undefined,
            "handleMouseWheelStart": undefined,
            "handleMouseWheelStop": undefined,
            "handlescroll": undefined,
            "handlescrollStart": undefined,
            "handlescrollStop": undefined,
            "latency": 300,
            "resetLeft": true,
            "resetTop": true
        };

        var settings = SmallGrid.Dom.extend({}, defaultSettings, options);

        return new ScrollHandler(SmallGrid.Dom.toElement(container), settings);
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Handler": {
            "Shared": {
                "GetInstance": GetInstance,
                "Handler": SharedHandler
            }
        }
    });

    function SharedHandler(settings) {
        var self = this,
            resizeTimer;

        window.addEventListener("click", handleClick);
        window.addEventListener("contextmenu", handleContextMenu);
        window.addEventListener("resize", handleResize);

        function handleClick(evt) {
            self.onClick.notify({
                event: evt
            });
        }

        function handleContextMenu(evt) {
            self.onContextMenu.notify({
                event: evt
            });
        }

        function handleResize(evt) {
            if (resizeTimer) {
                clearTimeout(resizeTimer);
            }

            resizeTimer = setTimeout(function () {
                self.onResize.notify({
                    event: evt
                });
            }, settings.latency);
        }

        function getSettings() {
            return settings;
        }

        function destroy() {
            clearTimeout(resizeTimer);
            window.removeEventListener("click", handleClick);
            window.removeEventListener("contextmenu", handleContextMenu);
            window.removeEventListener("resize", handleResize);
        }

        SmallGrid.Dom.extend(this, {
            "onClick": SmallGrid.Event.Create(),
            "onContextMenu": SmallGrid.Event.Create(),
            "onResize": SmallGrid.Event.Create(),
            "getSettings": getSettings,
            "destroy": destroy
        });
    }

    var handler;

    function GetInstance(options) {
        if (!handler) {
            var defaultSettings = {
                "latency": 400
            };

            var settings = SmallGrid.Dom.extend({}, defaultSettings, options);

            handler = new SharedHandler(settings);
        }

        return handler;
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Cell": {
            "Editor": {
                "Create": CreateEditor,
                "Checkbox": CheckboxEditor,
                "Float": FloatEditor,
                "Integer": IntegerEditor,
                "Text": TextEditor,
                "Select": SelectEditor
            }
        }
    });

    function createInput(cssClass, value, width) {
        var element = document.createElement("input");
        element.type = "text";
        element.className = cssClass;
        SmallGrid.Dom.setValue(element, value);
        SmallGrid.Dom.setStyles(element, { "width": width });
        return element;
    }

    function CheckboxEditor(context, settings) {
        var self = this,
            value = !context.value;

        this.destroy = function () { };

        this.getValue = function () {
            self.onChange.notify({
                "value": value
            });
            return value;
        };

        SmallGrid.Dom.extend(this, {
            "onInitialize": SmallGrid.Callback.Create(),
            "onChange": SmallGrid.Callback.Create(),
            "onDestroy": SmallGrid.Callback.Create()
        });

        self.onInitialize.notify({
            "value": context.value
        });
    }

    function FloatEditor(context, settings) {
        var self = this,
            value = context.value,
            element = createInput("grid-float-editor", value, context.column.width);

        this.append = function (cellNode) {
            cellNode.appendChild(element);
            return self;
        };

        this.remove = function () {
            if (element) {
                SmallGrid.Dom.remove(element);
            }
            return self;
        };

        this.destroy = function () {
            SmallGrid.Dom.remove(element);
            element = undefined;
            self.onDestroy.notify({});
        };

        this.getValue = function () {
            return convertValue(element.value);
        };

        this.setValue = function (value) {
            element.value = convertValue(value);
            self.onChange.notify({
                "value": value
            });
            return self;
        };

        this.focus = function () {
            if (element.matches(":focus") === false) {
                element.value = self.getValue();
                element.select();
            }
            return self;
        };

        function convertValue(value) {
            return parseFloat(value, 10) || 0;
        }

        SmallGrid.Dom.extend(this, {
            "onInitialize": SmallGrid.Callback.Create(),
            "onChange": SmallGrid.Callback.Create(),
            "onDestroy": SmallGrid.Callback.Create()
        });

        self.onInitialize.notify({
            "value": value
        });
    }

    function IntegerEditor(context, settings) {
        var self = this,
            value = context.value,
            element = createInput("grid-integer-editor", value, context.column.width);

        this.append = function (cellNode) {
            cellNode.appendChild(element);
            return self;
        };

        this.remove = function () {
            if (element) {
                SmallGrid.Dom.remove(element);
            }
            return self;
        };

        this.destroy = function () {
            SmallGrid.Dom.remove(element);
            element = undefined;
            self.onDestroy.notify({});
        };

        this.getValue = function () {
            return convertValue(element.value);
        };

        this.setValue = function (value) {
            element.value = convertValue(value);
            self.onChange.notify({
                "value": value
            });
            return self;
        };

        this.focus = function () {
            if (element.matches(":focus") === false) {
                element.value = self.getValue();
                element.select();
            }
            return self;
        };

        function convertValue(value) {
            return parseInt(value, 10) || 0;
        }

        SmallGrid.Dom.extend(this, {
            "onInitialize": SmallGrid.Callback.Create(),
            "onChange": SmallGrid.Callback.Create(),
            "onDestroy": SmallGrid.Callback.Create()
        });

        self.onInitialize.notify({
            "value": value
        });
    }

    function TextEditor(context, settings) {
        var self = this,
            value = context.value,
            element = createInput("grid-text-editor", value, context.column.width);

        this.append = function (cellNode) {
            cellNode.appendChild(element);
            return self;
        };

        this.remove = function () {
            if (element) {
                SmallGrid.Dom.remove(element);
            }
            return self;
        };

        this.destroy = function () {
            SmallGrid.Dom.remove(element);
            element = undefined;
            self.onDestroy.notify({});
        };

        this.getValue = function () {
            return element.value;
        };

        this.setValue = function (value) {
            SmallGrid.Dom.setValue(element, value);
            self.onChange.notify({
                "value": value
            });
            return self;
        };

        this.focus = function () {
            if (element.matches(":focus") === false) {
                element.value = self.getValue();
                element.select();
            }
            return self;
        };


        SmallGrid.Dom.extend(this, {
            "onInitialize": SmallGrid.Callback.Create(),
            "onChange": SmallGrid.Callback.Create(),
            "onDestroy": SmallGrid.Callback.Create()
        });

        self.onInitialize.notify({
            "value": value
        });
    }


    function SelectEditor(context, settings) {
        var self = this,
            option = context.value || { text: "", value: "" },
            element = document.createElement("select");

        element.className = "grid-select-editor";

        this.append = function (cellNode) {
            cellNode.appendChild(element);
            return self;
        };

        this.remove = function () {
            if (element) {
                SmallGrid.Dom.remove(element);
            }
            return self;
        };

        this.destroy = function () {
            SmallGrid.Dom.remove(element);
            element = undefined;
            self.onDestroy.notify({});
        };

        this.getValue = function () {
            var selected = element.options[element.selectedIndex];
            return { text: selected ? selected.textContent : "", value: selected ? selected.value : null };
        };

        this.setValue = function (value) {
            SmallGrid.Dom.setValue(element, value);
            self.onChange.notify({
                "value": value
            });
            return self;
        };

        this.focus = function () {
            element.focus();
            return self;
        };

        this.setSource = function (values) {
            if (values.constructor === Array) {
                var options = '';
                var selected = false;
                for (var i = 0; i < values.length; i++) {
                    selected = option.value === values[i].value;
                    options += '<option value="' + SmallGrid.Utils.escapeHtml(values[i].value) + '"' + (selected ? " selected" : "") + '>' + SmallGrid.Utils.escapeHtml(values[i].text) + '</option>';
                }
                element.insertAdjacentHTML("beforeend", options);
            }
        };

        SmallGrid.Dom.extend(this, {
            "onInitialize": SmallGrid.Callback.Create(),
            "onChange": SmallGrid.Callback.Create(),
            "onDestroy": SmallGrid.Callback.Create()
        });

        self.onInitialize.notify({
            "value": option
        });
    }

    function CreateEditor(name, context, settings) {
        if (!name.length) {
            throw new TypeError("Editor name is not defined");
        }

        if (settings instanceof Object === false) {
            throw new TypeError("Settings is not defined");
        }

        if (SmallGrid.Utils.isFunction(name, SmallGrid.Cell.Editor) === false) {
            throw new TypeError("name is not defined");
        }

        return new SmallGrid.Cell.Editor[name](context, settings);
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Cell": {
            "Formatter": {
                "Checkbox": checkboxFormatter,
                "Date": dateFormatter,
                "Default": defaultFormatter,
                "Float": floatFormatter,
                "Integer": integerFormatter,
                "Money": moneyFormatter,
                "Select": selectFormatter,
                "None": defaultFormatter,
                "Radio": radioFormatter,
                "Text": defaultFormatter
            }
        }
    });

    function defaultFormatter(value, column, row, settings) {
        return SmallGrid.Utils.escapeHtml(value);
    }

    function checkboxFormatter(value, column, row, settings) {
        return value ? "<i class='grid-icon grid-icon-checkbox-checked'></i>" : "<i class='grid-icon grid-icon-checkbox'></i>";
    }

    function radioFormatter(value, column, row, settings) {
        return value ? "<i class='grid-icon grid-icon-radio-checked'></i>" : "<i class='grid-icon grid-icon-radio'></i>";
    }

    function floatFormatter(value, column, row, settings) {
        return (parseFloat(value) || 0).toFixed(settings.formatter.floatFormatter.decimals).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    }

    function integerFormatter(value, column, row, settings) {
        return (parseInt(value, 10) || 0).toFixed(settings.formatter.integerFormatter.decimals).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    }

    function moneyFormatter(value, column, row, settings) {
        value = +value;
        if (!isNaN(value)) {
            return new Intl.NumberFormat(settings.formatter.moneyFormatter.locales, settings.formatter.moneyFormatter.options).format(value);
        }
        return defaultFormatter(value, column, row, settings);
    }

    function dateFormatter(value, column, row, settings) {
        var date = value instanceof Date ? value : Date.parse(value);

        if (!isNaN(date)) {
            return new Intl.DateTimeFormat(settings.formatter.dateFormatter.locales, settings.formatter.dateFormatter.options).format(date);
        }

        return defaultFormatter(value, column, row, settings);
    }

    function selectFormatter(value, column, row, settings) {
        return SmallGrid.Utils.escapeHtml(value instanceof Object ? value.text : value);
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Cell": {
            "HeaderFormatter": {
                "Default": defaultFormatter,
                "Checkbox": checkboxFormatter,
                "SelectionCheckbox": selectionCheckboxFormatter,
                "Star": starFormatter
            }
        }
    });

    function defaultFormatter(column, settings) {
        return SmallGrid.Utils.escapeHtml(column.name);
    }

    function checkboxFormatter(column, settings) {
        return column[column.field] ? "<i class='grid-icon grid-icon-checkbox-checked' data-click-type='checkbox'></i>" : "<i class='grid-icon grid-icon-checkbox' data-click-type='checkbox'></i>";
    }

    function selectionCheckboxFormatter(column, settings) {
        return column[column.field] ? "<i class='grid-icon grid-icon-checkbox-checked' data-click-type='selection-checkbox'></i>" : "<i class='grid-icon grid-icon-checkbox' data-click-type='selection-checkbox'></i>";
    }

    function starFormatter(column, settings) {
        return column[column.field] ? "<i class='grid-icon grid-icon-star-checked' data-click-type='star'></i>" : "<i class='grid-icon grid-icon-star' data-click-type='star'></i>";
    }


})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Grid": {
            "Create": CreateModel,
            "Model": GridModel
        }
    });

    function GridModel($container, context, settings) {
        var self = this,
            plugins = {},
            version = "0.7.0",
            id = SmallGrid.Utils.createGuid();

        /*
         * Init & Destroy
         */
        function init() {
            registerPlugins(settings.plugins);

            var contextKeys = ["windowManager", "view", "viewModel"];
            for (var i = 0; i < contextKeys.length; i++) {
                context[contextKeys[i]].init();
            }

            self.onInitialize.notify({});
            return self;
        }

        function destroy() {
            unregisterPlugins();

            var contextKeys = ["windowManager", "view", "viewModel", "rowsModel", "columnsModel"];
            for (var i = 0; i < contextKeys.length; i++) {
                context[contextKeys[i]].destroy();
                delete context[contextKeys[i]];
            }

            self.onDestroy.notify({});
        }
        /*
         * WindowManager
         */
        function getWindowManager() {
            return context.windowManager;
        }

        /*
         * View
         */
        function getView() {
            return context.view;
        }

        /*
         * View model
         */
        function getViewModel() {
            return context.viewModel;
        }

        function getRowsModel() {
            return context.rowsModel;
        }

        function getColumnsModel() {
            return context.columnsModel;
        }

        /*
         * Settings
         */
        function getSettings() {
            return settings;
        }

        /*
         * Plugins
         */
        function getPlugin(name) {
            if (plugins[name]) {
                return plugins[name];
            }
        }

        function getPlugins() {
            return plugins;
        }

        function isRegisteredPlugin(name) {
            return plugins[name] !== undefined;
        }

        function registerPlugin(name, pluginSettings) {
            if (isRegisteredPlugin(name)) {
                unregisterPlugin(name);
            }

            var plugin = SmallGrid.Plugins.Create(
                name,
                context,
                settings,
                pluginSettings
            );

            if (!plugin) {
                throw new Error("Plugin is not defined.");
            }

            plugins[name] = plugin;
        }

        // Skips plugins that are not loaded in the current bundle.
        function registerPlugins(plugins) {
            var keys = Object.keys(plugins);
            for (var i = 0; i < keys.length; i++) {
                if (SmallGrid.Utils.isFunction(keys[i], SmallGrid.Plugins)) {
                    registerPlugin(keys[i], plugins[keys[i]]);
                }
            }
        }

        function unregisterPlugin(name) {
            if (plugins[name]) {
                plugins[name].destroy();
                delete plugins[name];
            }
        }

        function unregisterPlugins() {
            var keys = Object.keys(plugins);
            for (var i = 0; i < keys.length; i++) {
                unregisterPlugin(keys[i]);
            }
        }

        /*
         * Other
         */
        function getVersion() {
            return version;
        }

        function getId() {
            return id;
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,

            "getId": getId,
            "getPlugin": getPlugin,
            "getPlugins": getPlugins,
            "getSettings": getSettings,
            "getVersion": getVersion,
            "getView": getView,
            "getViewModel": getViewModel,
            "getRowsModel": getRowsModel,
            "getColumnsModel": getColumnsModel,
            "getWindowManager": getWindowManager,
            "isRegisteredPlugin": isRegisteredPlugin,
            "registerPlugin": registerPlugin,
            "registerPlugins": registerPlugins,
            "unregisterPlugin": unregisterPlugin,
            "unregisterPlugins": unregisterPlugins,

            "onInitialize": SmallGrid.Callback.Create(),
            "onDestroy": SmallGrid.Callback.Create()
        });
    }

    function CreateModel($container, rows, columns, options, autoInit) {
        var settings = SmallGrid.Settings.Create(options || {});
        var rowsModel = SmallGrid.Row.Create(rows || [], settings);
        var columnsModel = SmallGrid.Column.Create(columns || [], settings);
        var viewModel = SmallGrid.View.Model.Create(rowsModel, columnsModel, settings, false);
        var view = SmallGrid.View.Create($container, viewModel, settings, false);
        var windowManager = SmallGrid.View.Window.Create(view, settings, false);

        var grid = new GridModel(
            $container,
            {
                "columnsModel": columnsModel,
                "rowsModel": rowsModel,
                "view": view,
                "viewModel": viewModel,
                "windowManager": windowManager
            },
            settings
        );

        if (autoInit !== false) grid.init();

        return grid;

    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "Create": Create
        }
    });

    function Create(name, context, settings, pluginSettings) {
        if (!name.length) {
            throw new Error("Plugin name is not defined.");
        }

        if (context.view instanceof SmallGrid.View.View === false) {
            throw new TypeError("View is not defined");
        }

        if (context.windowManager instanceof SmallGrid.View.Window.Manager === false) {
            throw new TypeError("WindowManager is not defined");
        }

        if (settings instanceof Object === false) {
            throw new TypeError("Settings is not defined");
        }

        if (SmallGrid.Utils.isFunction(name, SmallGrid.Plugins) !== true) {
            throw new TypeError("name is not defined");
        }

        settings.plugins[name] = SmallGrid.Dom.extend(true, settings.plugins[name] || {}, pluginSettings || {});
        var plugin = new SmallGrid.Plugins[name](context, settings);
        return plugin.init();

    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "CellAlign": CellAlignPlugin
        }
    });

    function headerColumnCssFormatter(column, opts, isLastColumn) {

    }

    function CellAlignPlugin(context, settings) {
        var self = this;

        var editOptions = {
            enabled: false
        };

        function init() {
            //register plugin settings
            if (!settings.plugins.CellAlign) {
                settings.plugins.CellAlign = {
                    enabled: false
                };
            }

            context.view.getBuilder().onHeaderColumnCss.subscribe(buildHeaderColumnCss);
            context.view.getBuilder().onCellCss.subscribe(buildCellCss);
            context.view.getBuilder().onRowCss.subscribe(buildRowCss);
            return self;
        }

        function destroy() {
            context.view.getBuilder().onHeaderColumnCss.unsubscribe(buildHeaderColumnCss);
            context.view.getBuilder().onCellCss.unsubscribe(buildCellCss);
            context.view.getBuilder().onRowCss.unsubscribe(buildRowCss);
        }

        /*
         * Handlers
         */
        function buildCellCss(cellCssClass, args) {
            switch (args.column.align) {
                case "center":
                    cellCssClass.push(settings.cssClass.cellAlignCenter);
                    break;
                case "right":
                    cellCssClass.push(settings.cssClass.cellAlignRight);
                    break;
            }
            return cellCssClass;
        }

        function buildHeaderColumnCss(cellCssClass, args) {
            switch (args.column.align) {
                case "center":
                    cellCssClass.push(settings.cssClass.cellAlignCenter);
                    break;
                case "right":
                    cellCssClass.push(settings.cssClass.cellAlignRight);
                    break;
            }
            return cellCssClass;
        }

        function buildRowCss(rowCssClass, args) {

            switch (args.row.valign || settings.rows.valign) {
                case "middle":
                    rowCssClass.push(settings.cssClass.rowValignMiddle);
                    break;
                case "top":
                    rowCssClass.push(settings.cssClass.rowValignTop);
                    break;
                case "bottom":
                    rowCssClass.push(settings.cssClass.rowValignBottom);
                    break;
                case "baseline":
                    rowCssClass.push(settings.cssClass.rowValignBaseline);
                    break;
            }
            return rowCssClass;
        }

        function alignRow(row, align) {
            if (row) {
                var request = context.view.suspendRender();
                context.rowsModel.setRowPropertyById(row.id, 'valign', align);
                context.view.resumeRender(request);
            }
        }

        function alignColumn(column, align) {
            if (column) {
                var request = context.view.suspendRender();
                context.columnsModel.setColumnPropertyById(column.id, 'align', align);
                context.view.resumeRender(request);
            }
        }

        /*
         * Public api
         */
        function alignColumnByIndex(idx, align) {
            alignColumn(context.columnsModel.getColumnByIndex(idx), align);
        }

        function alignColumnById(id, align) {
            alignColumn(context.columnsModel.getColumnById(id), align);
        }

        function alignRowByIdx(idx, align) {
            alignRow(context.rowsModel.getRowByIndex(idx), align);
        }

        function alignRowById(id, align) {
            alignRow(context.rowsModel.getRowById(id), align);
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,

            "alignRowByIdx": alignRowByIdx,
            "alignRowById": alignRowById,
            "alignColumnByIndex": alignColumnByIndex,
            "alignColumnById": alignColumnById
        });
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "CellEdit": CellEditPlugin
        }
    });

    function CellEditPlugin(context, settings) {
        var self = this;

        var editOptions = {
            enabled: false
        };

        function init() {
            //register plugin settings
            if (!settings.plugins.CellEdit) {
                settings.plugins.CellEdit = {
                    enabled: false,
                    editOnClick: false,//when true, editor loaded after click
                    autoFocus: true//autofocus edited cell when scrolling
                };
            }

            context.view.onAfterRowsRendered.subscribe(handleAfterRowsRendered);
            context.view.onBeforeRowsRendered.subscribe(handleBeforeRowsRendered);
            context.view.onCellClick.subscribe(handleCellClick);
            context.view.onCellDblClick.subscribe(handleCellDblClick);
            context.view.onCellKeyDown.subscribe(handleCellKeyDown);
            context.view.onScrollStop.subscribe(handleScrollStop);

            context.view.getBuilder().onCellCss.subscribe(buildCellCss);

            return self;
        }

        function destroy() {
            context.view.onAfterRowsRendered.unsubscribe(handleAfterRowsRendered);
            context.view.onBeforeRowsRendered.unsubscribe(handleBeforeRowsRendered);
            context.view.onCellClick.unsubscribe(handleCellClick);
            context.view.onCellDblClick.unsubscribe(handleCellDblClick);
            context.view.onCellKeyDown.unsubscribe(handleCellKeyDown);
            context.view.onScrollStop.unsubscribe(handleScrollStop);

            context.view.getBuilder().onCellCss.unsubscribe(buildCellCss);

            cancelEdit();
        }

        /*
         * Handlers
         */

        function buildCellCss(cellCssClass, args) {
            if (args.row.editMode === true && args.column.editMode === true) {
                cellCssClass.push(settings.cssClass.cellEdit);
            } else {
                switch (args.column.editor) {
                    case "Date":
                        cellCssClass.push("grid-date-icon-formatter");
                        break;
                    case "Checkbox":
                        break;
                    case "Float":
                    case "Integer":
                    case "Text":
                        cellCssClass.push("grid-text-icon-formatter");
                        break;
                    case "Select":
                        cellCssClass.push("grid-select-icon-formatter");
                        break;
                }
            }

            return cellCssClass;
        }

        function handleScrollStop(evt) {
            if (isEditMode() === true && settings.plugins.CellEdit.autoFocus === true && settings.plugins.CellEdit.enabled === true) {
                if (context.view.isCellVisible(editOptions.column.id, editOptions.row.id)) {
                    editOptions.editor.focus();
                }
            }
        }

        function handleBeforeRowsRendered(evt) {
            if (isEditMode() === true && settings.plugins.CellEdit.enabled === true) {
                editOptions.editor.remove();
            }
        }

        function handleAfterRowsRendered(evt) {
            if (isEditMode() === true && settings.plugins.CellEdit.enabled === true) {
                var cellNode = context.view.getCellNodeById(editOptions.column.id, editOptions.row.id);
                if (cellNode) {
                    editOptions.editor.append(cellNode);
                    if (editOptions.addFocusOnce === true) {
                        editOptions.addFocusOnce = false;
                        editOptions.editor.focus();
                    }
                }
            }
        }

        function handleCellDblClick(evt) {
            if (settings.plugins.CellEdit.enabled !== true) return;
            if (isEditMode() === true && evt.column.id === editOptions.column.id && evt.row.id === editOptions.row.id) {
                editOptions.editor.focus();
            }

            if (settings.plugins.CellEdit.editOnClick === false) {
                editCellById(evt.column.id, evt.row.id);
            }
        }

        function handleCellClick(evt) {
            if (settings.plugins.CellEdit.enabled !== true) return;
            if (isEditMode() === true && evt.column.id === editOptions.column.id && evt.row.id === editOptions.row.id) {
                editOptions.editor.focus();
            }

            if (settings.plugins.CellEdit.editOnClick === true) {
                editCellById(evt.column.id, evt.row.id);
            }
        }

        function handleCellKeyDown(evt) {
            if (evt && evt.event && settings.plugins.CellEdit.enabled === true) {
                switch (evt.event.keyCode) {
                    case 13:
                        if (evt.event.target && evt.event.target.tagName !== "TEXTAREA") {
                            applyEdit();
                        }
                        break;
                    case 27:
                        cancelEdit();
                        break;
                }
            }
        }

        /*
         * Public api
         */
        function editCellById(columnId, rowId) {
            if (isEditMode() === true) {
                if (editOptions.column.id !== columnId || editOptions.row.id !== rowId) {
                    applyEdit();
                }
            }

            if (isEditMode() === false) {
                var column = context.viewModel.getColumnById(columnId);
                var row = context.viewModel.getRowById(rowId);
                if (row && column && row.editable && column.editable && column.editor) {
                    var request = context.view.suspendRender();

                    editOptions = {
                        enabled: true,
                        addFocusOnce: true,
                        row: row,
                        column: column,
                        editor: SmallGrid.Cell.Editor.Create(
                            column.editor,
                            {
                                "row": row,
                                "column": column,
                                "value": row.item[column.field],
                                "windowManager": context.windowManager,
                                "settings": settings
                            },
                            settings
                        )
                    };

                    self.onCellEdited.notify({
                        row: editOptions.row,
                        column: editOptions.column,
                        editor: editOptions.editor
                    });

                    context.columnsModel.setColumnPropertyById(
                        column.id,
                        'editMode',
                        true
                    );

                    context.rowsModel.setRowPropertyById(
                        row.id,
                        'editMode',
                        true
                    );

                    var cellNode = context.view.getCellNodeById(column.id, row.id);
                    if (cellNode) {
                        cellNode.className += ' ' + settings.cssClass.cellEdit;
                        cellNode.innerHTML = '';
                    }

                    context.view.resumeRender(request);

                    if (SmallGrid.Utils.isFunction("append", editOptions.editor) === false) {
                        applyEdit();
                    }
                }
            }
        }

        function getEditor() {
            if (isEditMode() === true) {
                return editOptions.editor;
            }
        }

        function isEditMode() {
            return editOptions.enabled === true;
        }

        function applyEdit() {
            if (isEditMode() === true) {
                var request = context.view.suspendRender();

                var column = context.columnsModel.getColumnById(editOptions.column.id);
                var row = context.rowsModel.getRowById(editOptions.row.id);
                if (column && row) {
                    column.editMode = false;
                    context.columnsModel.updateColumn(column);

                    row.item[editOptions.column.field] = editOptions.editor.getValue();
                    row.editMode = false;
                    context.rowsModel.updateRow(row);

                    var cellNode = context.view.getCellNodeById(editOptions.column.id, editOptions.row.id);
                    if (cellNode) {
                        cellNode.className = cellNode.className.replace(' ' + settings.cssClass.cellEdit, '');
                        cellNode.innerHTML = context.view.getBuilder().buildCellContentHtml(column, row);
                    }
                }

                editOptions.editor.destroy();
                editOptions = {
                    enabled: false
                };
                context.view.resumeRender(request);
            }
            return self;
        }

        function cancelEdit() {
            if (isEditMode() === true) {
                var request = context.view.suspendRender();

                var column = context.columnsModel.getColumnById(editOptions.column.id);
                var row = context.rowsModel.getRowById(editOptions.row.id);
                if (column && row) {
                    column.editMode = false;
                    context.columnsModel.updateColumn(column);

                    row.editMode = false;
                    context.rowsModel.updateRow(row);

                    var cellNode = context.view.getCellNodeById(editOptions.column.id, editOptions.row.id);
                    if (cellNode) {
                        cellNode.className = cellNode.className.replace(' ' + settings.cssClass.cellEdit, '');
                        cellNode.innerHTML = context.view.getBuilder().buildCellContentHtml(column, row);
                    }
                }

                editOptions.editor.destroy();
                editOptions = {
                    enabled: false
                };
                context.view.resumeRender(request);
            }
            return self;
        }


        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,

            "applyEdit": applyEdit,
            "cancelEdit": cancelEdit,
            "editCellById": editCellById,
            "getEditor": getEditor,
            "isEditMode": isEditMode,

            "onCellEdited": SmallGrid.Callback.Create()

        });
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "AutoResize": AutoResizePlugin
        }
    });

    function AutoResizePlugin(context, settings) {
        var self = this;
        /*
         * Init && destroy
         */
        function init() {
            //register plugin settings
            if (!settings.plugins.AutoResize) {
                settings.plugins.AutoResize = {
                    enabled: false
                };
            }

            context.view.onViewResized.subscribe(handleViewResized);
            return self;
        }

        function destroy() {
            context.view.onViewResized.unsubscribe(handleViewResized);
        }

        /*
         * Handlers
         */
        function handleViewResized() {
            if (settings.plugins.AutoResize.enabled === true) {
                resizeColumns();
            }
        }

        function resizeColumnsWidth(allColumns, scrollBarWidth, cellOuterWidth) {
            var contentSize = context.view.getContentSize();
            var updateColumns = allColumns.slice();
            var total =
                {
                    minWidth: 0,
                    maxWidth: 0,
                    width: 0
                },
                contentWidth = contentSize.width - updateColumns.length * cellOuterWidth - scrollBarWidth;

            for (var i = updateColumns.length - 1; i >= 0; i--) {
                var updateColumn = updateColumns[i];
                if (updateColumn.resizeable === false) {
                    contentWidth -= updateColumn.width;
                    updateColumns.splice(i, 1);
                    continue;
                }
                total.minWidth += updateColumn.minWidth;
                total.maxWidth += updateColumn.maxWidth;
                total.width += updateColumn.width;
            }

            if (total.minWidth <= contentWidth && contentWidth <= total.maxWidth) {
                var columns = updateColumns.slice();
                while (columns.length > 0) {
                    var ratio = contentWidth / total.width;
                    total.width = 0;

                    for (i = columns.length - 1; i >= 0; i--) {
                        var column = columns[i];
                        var newColumnWidth = Math.max(
                            Math.min(
                                Math.floor(column.width * ratio),
                                column.maxWidth
                            ),
                            column.minWidth
                        );

                        total.width += newColumnWidth;

                        if (column.width === newColumnWidth) {
                            if (columns.length === 1 && contentWidth !== column.width) {
                                column.width += contentWidth - column.width;
                            }
                            contentWidth -= column.width;
                            columns.splice(i, 1);
                            continue;
                        }

                        column.width = newColumnWidth;
                    }
                }
            }
            return updateColumns;
        }

        /*
         * Public API
         */
        function resizeColumns() {
            var updateColumns = resizeColumnsWidth(
                context.columnsModel.getColumns(),
                context.view.isVerticalScrollVisible() === true ? settings.scrollbarDimensions.width : 0,
                settings.cellOuterSize.width
            );

            context.view.suspendRender(function () {
                context.columnsModel.updateColumns(updateColumns);
            });

            return self;
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,

            "resizeColumns": resizeColumns
        });

    }

})(window.SmallGrid = window.SmallGrid || {});
(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "ColumnCheckbox": ColumnCheckboxPlugin
        }
    });

    function ColumnCheckboxPlugin(context, settings) {
        var self = this,
            suspended = false;
        /*
         * Init && destroy
         */
        function init() {
            //register plugin settings
            if (!settings.plugins.ColumnCheckbox) {
                settings.plugins.ColumnCheckbox = {
                    enabled: false,
                };
            }

            context.view.onHeaderClick.subscribe(handleHeaderClick);
            return self;
        }

        function destroy() {
            context.view.onHeaderClick.unsubscribe(handleHeaderClick);
        }

        /*
         * Handlers
         */
        function handleHeaderClick(evt) {
            if (settings.plugins.RowSelection.enabled !== true) return;

            if (isSuspended() === false && evt.type === "checkbox" && evt.column && evt.column.headerFormatter === "Checkbox") {
                var request = suspend();

                var headerNode = context.view.getColumnNodeById(evt.column.id);
                if (headerNode) {
                    headerNode.className += ' ' + settings.cssClass.disabledColor;
                }

                changeColumnRows(evt.column, evt.column[evt.column.field]);

                if (headerNode) {
                    headerNode.className.replace(' ' + settings.cssClass.disabledColor, '');
                }

                resume(request);
            }
        }

        /*
         * Internal
         */
        function changeColumnRows(column, value) {
            if (column) {
                if (column.headerFormatter === "Checkbox") {
                    context.columnsModel.setColumnPropertyById(column.id, column.field, !value);
                }
                context.rowsModel.items.setItemsProperty(column.field, !value);
            }
        }

        function isSuspended() {
            return suspended;
        }

        function suspend() {
            suspended = true;
            return context.view.suspendRender();
        }

        function resume(request) {
            suspended = false;
            context.view.resumeRender(request);
        }

        /**
         * API
         */
        function toggleColumnbyId(id, callback) {
            var column = context.columnsModel.getColumnById(id);
            if (column && callback && typeof callback === "function") {
                var request = suspend();
                context.rowsModel.foreach(function (row) {
                    return callback(column, row);
                });
                resume(request);
            }
        }

        function toggleColumnByIndex(idx, callback) {
            var column = context.columnsModel.getColumnByIndex(idx);
            if (column && callback && typeof callback === "function") {
                var request = suspend();
                context.rowsModel.foreach(function (row) {
                    return callback(column, row);
                });
                resume(request);
            }
        }

        function checkColumnById(id) {
            var column = context.columnsModel.getColumnById(id);
            if (column) {
                var request = suspend();
                changeColumnRows(column, false);
                resume(request);
            }
        }

        function checkColumnByIndex(idx) {
            var column = context.columnsModel.getColumnByIndex(idx);
            if (column) {
                var request = suspend();
                changeColumnRows(column, false);
                resume(request);
            }
        }

        function uncheckColumnById(id) {
            var column = context.columnsModel.getColumnById(id);
            if (column) {
                var request = suspend();
                changeColumnRows(column, true);
                resume(request);
            }
        }

        function uncheckColumnByIndex(idx) {
            var column = context.columnsModel.getColumnByIndex(idx);
            if (column) {
                var request = suspend();
                changeColumnRows(column, true);
                resume(request);
            }
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,
            "toggleColumnbyId": toggleColumnbyId,
            "toggleColumnByIndex": toggleColumnByIndex,
            "checkColumnById": checkColumnById,
            "checkColumnByIndex": checkColumnByIndex,
            "uncheckColumnById": uncheckColumnById,
            "uncheckColumnByIndex": uncheckColumnByIndex
        });
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "ColumnFilterMenu": ColumnFilterMenu
        }
    });

    function ColumnFilterMenu(context, settings) {
        var self = this,
            lastActiveColumnId = null;

        /*
         * Init && destroy
         */
        function init() {
            //register plugin settings
            if (!settings.plugins.ColumnFilterMenu) {
                settings.plugins.ColumnFilterMenu = {
                    enabled: false
                };
            }

            context.view.onHeaderClick.subscribe(handleHeaderClick);
            context.view.onScrollStart.subscribe(handleScrollStart);
            return self;
        }

        function destroy() {
            context.view.onHeaderClick.unsubscribe(handleHeaderClick);
            context.view.onScrollStart.unsubscribe(handleScrollStart);
        }

        /*
         * Handlers
         */
        function handleScrollStart() {
            if (settings.plugins.ColumnFilterMenu.enabled === true) {
                hideWindow();
            }
        }

        function handleHeaderClick(evt) {
            if (evt && evt.type && evt.type === "menu" && settings.plugins.ColumnFilterMenu.enabled === true) {
                evt.stopPropagation();
                lastActiveColumnId = evt.column.id;

                var isVisible = context.windowManager.isVisible(evt.column.id);
                context.windowManager.hideWindows();

                if (context.windowManager.isWindow(evt.column.id) === false) {

                    context.windowManager.createWindow(
                        evt.column.id,
                        buildElements(evt.column.id),
                        {
                            filter: new SmallGrid.Query.Filter(evt.column.field)
                        }
                    );

                    context.windowManager.showWindowNearTarget(evt.column.id, evt.event.target);
                } else if (isVisible === false) {
                    context.windowManager.showWindow(evt.column.id);
                }
            }
        }

        function buildElements(id) {
            var element = SmallGrid.Dom.create("div", "grid-header-menu");
            element.innerHTML = "<form><div class=\"grid-header-menu-content\">" +
                "<select name=\"type1\"><option value=\"contains\">Contains</option><option value=\"doesnotcontain\">Does not contains</option><option value=\"eq\">Is equal to</option><option value=\"neq\">Is not equal to</option><option value=\"startswith\">Starts with</option><option value=\"endswith\">Ends with</option></select>" +
                "<input type=\"text\" name=\"value1\" value=\"\"/>" +
                "<select name=\"operator\"><option value=\"and\">And</option><option value=\"or\">Or</option></select>" +
                "<select name=\"type2\"><option value=\"contains\">Contains</option><option value=\"doesnotcontain\">Does not contains</option><option value=\"eq\">Is equal to</option><option value=\"neq\">Is not equal to</option><option value=\"startswith\">Starts with</option><option value=\"endswith\">Ends with</option></select>" +
                "<input type=\"text\" name=\"value2\" value=\"\"/>" +
                "<input type=\"submit\" name=\"Filter\" value=\"Filter\" class=\"btn-submit\"/>" +
                "<input type=\"reset\" name=\"Clear\" value=\"Clear\" class=\"btn-clear\"/>" +
                "</div></form>";

            var form = element.firstElementChild;
            form.addEventListener("submit", function (evt) {
                handleMenuSubmit(evt, id);
            });
            form.addEventListener("reset", function (evt) {
                handleMenuClear(evt, id);
            });
            form.addEventListener("click", handleMenuClick);

            return element;
        }

        function getFormValues(element) {
            return {
                "value": [element.querySelector("input[name='value1']").value, element.querySelector("input[name='value2']").value],
                "type": [element.querySelector("select[name='type1']").value, element.querySelector("select[name='type2']").value],
                "operator": element.querySelector("select[name='operator']").value
            };
        }

        function getUnmarkedClass(column) {
            return column.headerCssClass.replace(' ' + settings.cssClass.headerFilterActive, '');
        }

        /*
         * Menu handlers
         */
        function handleMenuSubmit(evt, id) {
            evt.preventDefault();

            var data = context.windowManager.getWindow(id);
            if (data && data.opts) {
                var column = context.columnsModel.getColumnById(id);
                if (column) {
                    var filter = data.opts.filter;
                    var formValues = getFormValues(data.container);

                    data.opts.filter.clear();
                    data.opts.filter.add(formValues.type[0], formValues.value[0]);
                    if (formValues.value[1]) {
                        data.opts.filter.add(formValues.operator);
                        data.opts.filter.add(formValues.type[1], formValues.value[1]);
                    }

                    column.headerCssClass = getUnmarkedClass(column) + ' ' + settings.cssClass.headerFilterActive;
                    context.columnsModel.updateColumn(column);
                    context.viewModel.setFilter(filter);
                    context.windowManager.hideWindow(id);
                }
            }
        }

        function handleMenuClear(evt, id) {
            var data = context.windowManager.getWindow(id);
            if (data) {
                var column = context.columnsModel.getColumnById(id);
                if (column) {
                    column.headerCssClass = getUnmarkedClass(column);
                    context.columnsModel.updateColumn(column);

                    context.viewModel.clearFilterById(data.opts.filter.getId());
                    context.windowManager.hideWindow(id);
                }
            }
        }

        function handleMenuClick(evt) {
            evt.stopPropagation();
        }

        function hideWindow() {
            if (lastActiveColumnId !== null) {
                context.windowManager.hideWindow(lastActiveColumnId);
                lastActiveColumnId = null;
            }
        }
        /*
         * Public Api
         */
        function filterRows(filter) {
            var request = context.view.suspendRender();
            context.viewModel.setFilter(filter);
            context.view.resumeRender(request);
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,
            "filterRows": filterRows
        });
    }



})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "ColumnPickerMenu": ColumnPickerMenu
        }
    });

    function ColumnPickerMenu(context, settings) {
        var self = this;
        var currentId = "column-picker";

        /*
         * Init && destroy
         */
        function init() {
            //register plugin settings
            if (!settings.plugins.ColumnPickerMenu) {
                settings.plugins.ColumnPickerMenu = {
                    enabled: false
                };
            }
            context.view.onHeaderContextMenu.subscribe(handleHeaderContextMenu);
            return self;
        }

        function destroy() {
            context.view.onHeaderContextMenu.unsubscribe(handleHeaderContextMenu);
        }

        /*
         * Handlers
         */
        function handleHeaderContextMenu(evt) {

            if (evt && settings.plugins.ColumnPickerMenu.enabled === true) {
                evt.preventDefault();

                context.windowManager.hideWindows();
                if (context.windowManager.isWindow(currentId) === false) {
                    context.windowManager.createWindow(currentId, buildElements(currentId));
                } else {
                    var data = context.windowManager.getWindow(currentId);
                    if (data) {
                        SmallGrid.Dom.empty(data.container);
                        data.container.appendChild(buildElements(currentId));
                    }
                }

                context.windowManager.showWindowNearPosition(
                    currentId,
                    {
                        x: evt.event.pageX,
                        y: evt.event.pageY
                    },
                    10
                );
            }
        }

        function buildElements(id) {
            var element = SmallGrid.Dom.create("div", "grid-columnpicker-menu");
            var content = SmallGrid.Dom.create("div", "grid-columnpicker-menucontent");
            element.appendChild(content);
            content.innerHTML = buildContent();

            element.addEventListener("click", handleMenuClick);
            listenMouseLeave(element, id);

            return element;
        }

        function buildContent() {
            var html = '';
            var columns = context.columnsModel.getColumns();
            var totalHidden = columns.length - totalHiddenColumns(columns);

            for (var i = 0, length = columns.length; i < length; i++) {
                html += '<div><label><input type="checkbox" name="" ' + (columns[i].hidden === true ? '' : ' checked ') + ' value="' + SmallGrid.Utils.escapeHtml(columns[i].id) + '" ' + (totalHidden === 1 && columns[i].hidden === false ? ' disabled="disabled" ' : '') + '/> ' + buildName(columns[i]) + '</label></div>';
            }

            return html;
        }

        // Without a header formatter the name is html, the same as in the header. A column without a name is shown by its field.
        function buildName(column) {
            if (column.name && !column.headerFormatter) {
                return column.name;
            }
            return SmallGrid.Utils.escapeHtml(column.name || column.field);
        }

        function totalHiddenColumns(columns) {
            var counter = 0;
            for (var i = 0; i < columns.length; i++) {
                if (columns[i].hidden === true) counter++;
            }
            return counter;
        }

        /*
         * Handlers
         */
        // The mouseleave handler is attached on the first mouseenter, once per menu.
        function listenMouseLeave(element, id) {
            var listening = false;

            element.addEventListener("mouseenter", function () {
                if (listening === false) {
                    listening = true;
                    element.addEventListener("mouseleave", function () {
                        context.windowManager.hideWindow(id);
                    });
                }
            });
        }

        function handleMenuClick(evt) {
            evt.stopPropagation();
            if (evt.target) {
                var checkbox = evt.target.closest('input');
                if (checkbox) {
                    var columns = context.viewModel.getColumns();
                    var data;
                    var totalHidden = columns.length - totalHiddenColumns(columns);
                    if (totalHidden === 1 && checkbox.checked === false) {
                        evt.preventDefault();
                        return;
                    }

                    if (totalHidden === 1 && checkbox.checked === true) {
                        //enable disabled checkbox
                        data = context.windowManager.getWindow(currentId);
                        if (data) {
                            var disabled = data.container.querySelectorAll('input:disabled');
                            for (var i = 0; i < disabled.length; i++) {
                                disabled[i].removeAttribute('disabled');
                            }
                        }
                    } else if (totalHidden === 2 && checkbox.checked === false) {
                        //disable last checkbox
                        data = context.windowManager.getWindow(currentId);
                        if (data) {
                            var checked = data.container.querySelectorAll('input:checked');
                            for (var j = 0; j < checked.length; j++) {
                                checked[j].setAttribute('disabled', 'disabled');
                            }
                        }
                    }

                    context.columnsModel.setColumnPropertyById(checkbox.value, "hidden", !checkbox.checked);
                }
            }
        }

        /*
         * Public API
         */
        function hideColumnById(id) {
            context.columnsModel.setColumnPropertyById(id, "hidden", true);
        }

        function hideColumnByIndex(idx) {
            context.columnsModel.setColumnPropertyByIndex(idx, "hidden", true);
        }

        function showColumnById(id) {
            context.columnsModel.setColumnPropertyById(id, "hidden", false);
        }

        function showColumnByIndex(idx) {
            context.columnsModel.setColumnPropertyByIndex(idx, "hidden", false);
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,

            "hideColumnById": hideColumnById,
            "hideColumnByIndex": hideColumnByIndex,
            "showColumnById": showColumnById,
            "showColumnByIndex": showColumnByIndex
        });
    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "ColumnResize": ColumnResizePlugin
        }
    });

    function ColumnResizePlugin(context, settings) {
        var self = this,
            column,
            el = {},
            width;

        function init() {
            //register plugin settings
            if (!settings.plugins.ColumnResize) {
                settings.plugins.ColumnResize = {
                    enabled: false
                };
            }
            context.view.onColumnResize.subscribe(handleColumnResize);
            context.view.onColumnResizeStart.subscribe(handleColumnResizeStart);
            context.view.onColumnResizeStop.subscribe(handleColumnResizeStop);
            return self;
        }

        function destroy() {
            context.view.onColumnResize.unsubscribe(handleColumnResize);
            context.view.onColumnResizeStart.unsubscribe(handleColumnResizeStart);
            context.view.onColumnResizeStop.unsubscribe(handleColumnResizeStop);

            el = {};
            column = null;
        }

        function handleColumnResize(evt) {
            if (column && el.lastHeaderCol && settings.plugins.ColumnResize.enabled === true) {
                width = Math.max(
                    Math.min(
                        parseInt(evt.width, 10),
                        column.maxWidth
                    ),
                    column.minWidth
                );

                if (el.headerCol) SmallGrid.Dom.setStyles(el.headerCol, { width: width + settings.cellOuterSize.width });
                if (el.contentCol) SmallGrid.Dom.setStyles(el.contentCol, { width: width + settings.cellOuterSize.width });
            }
        }

        function handleColumnResizeStart(evt) {
            if (settings.plugins.ColumnResize.enabled !== true) return;

            column = context.viewModel.getColumnByIndex(evt.cellIndex);

            var headerTable = context.view.getNode('headerTable');
            var contentTable = context.view.getNode('contentTable');
            var headerCols = headerTable.querySelectorAll("colgroup > col");
            var contentCols = contentTable.querySelectorAll("colgroup > col");

            el = {
                headerCursorCells: Array.prototype.slice.call(context.view.getNode('headerTbody').querySelectorAll("." + settings.cssClass.cursorPointer)),
                headerCol: headerCols[evt.cellIndex],
                contentCol: contentCols[evt.cellIndex],
                lastHeaderCol: headerCols[headerCols.length - 1],
                lastContentCol: contentCols[contentCols.length - 1],
                contentCell: [],
                headerCell: []
            };

            if (column && el.lastHeaderCol) {

                if (settings.showLastColumn === true && el.lastHeaderCol.classList.contains(settings.cssClass.collLast)) {
                    SmallGrid.Dom.setStyles(el.lastHeaderCol, { width: document.documentElement.clientWidth });
                    if (el.lastContentCol) SmallGrid.Dom.setStyles(el.lastContentCol, { width: document.documentElement.clientWidth });
                }

                el.headerCell = headerTable.querySelectorAll('td.' + settings.cssClass.cellColumnLast);
                if (el.headerCell.length) toggleDisabled(el.headerCell, settings.cssClass.cellColumnLast);

                el.contentCell = contentTable.querySelectorAll('td.' + settings.cssClass.cellColumnLast);
                if (el.contentCell.length) toggleDisabled(el.contentCell, settings.cssClass.cellColumnLast);

                toggleDisabled(el.headerCursorCells, settings.cssClass.cursorPointer);
                SmallGrid.Dom.toggleClass(context.view.getNode('viewport'), settings.cssClass.cursorResize, true);
            }
        }

        function handleColumnResizeStop() {
            if (column && settings.plugins.ColumnResize.enabled === true) {

                if (el.headerCell.length) toggleEnabled(el.headerCell, settings.cssClass.cellColumnLast);
                if (el.contentCell.length) toggleEnabled(el.contentCell, settings.cssClass.cellColumnLast);

                toggleEnabled(el.headerCursorCells, settings.cssClass.cursorPointer);
                SmallGrid.Dom.toggleClass(context.view.getNode('viewport'), settings.cssClass.cursorResize, false);

                if (width) {
                    context.columnsModel.setColumnPropertyById(
                        column.id,
                        'width',
                        width
                    );
                }
            }
        }

        function toggleClasses(elements, added, removed) {
            for (var i = 0; i < elements.length; i++) {
                SmallGrid.Dom.toggleClass(elements[i], added, true);
                SmallGrid.Dom.toggleClass(elements[i], removed, false);
            }
        }

        function toggleEnabled(elements, cssClass) {
            toggleClasses(elements, cssClass, cssClass + '-disabled');
        }

        function toggleDisabled(elements, cssClass) {
            toggleClasses(elements, cssClass + '-disabled', cssClass);
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy
        });

    }
})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "ColumnSort": ColumnSortPlugin
        }
    });

    function ColumnSortPlugin(context, settings) {
        var self = this,
            suspended = false;

        /*
         * Init && destroy
         */
        function init() {
            //register plugin settings
            if (!settings.plugins.ColumnSort) {
                settings.plugins.ColumnSort = {
                    enabled: false
                };
            }

            context.view.onHeaderClick.subscribe(handleHeaderClick);
            return self;
        }

        function destroy() {
            context.view.onHeaderClick.unsubscribe(handleHeaderClick);
        }

        /*
         * Handlers
         */
        function handleHeaderClick(evt) {
            if (isSuspended()===false && evt && (evt.type === "" || evt.type === "sort") && settings.plugins.ColumnSort.enabled === true && evt.column.sortable === true) {
                var request = context.view.suspendRender();
                sortColumn(evt.column);
                context.view.resumeRender(request);
            }
        }

        function sortColumn(column, sortOrder) {
            if (column) {
                var newSortOrder = sortOrder === undefined ? SmallGrid.Utils.changeSortOrder(column.sortOrder) : sortOrder;
                context.columnsModel.setColumnsProperty("sortOrder", 0);//reset sorting
                context.columnsModel.setColumnPropertyById(column.id, "sortOrder", newSortOrder);
                context.viewModel.setSorter(new SmallGrid.Query.Sorter(column.field, newSortOrder, column.sortComparer));
            }
        }
        /*
         * Internal
         */
        function isSuspended() {
            return suspended;
        }

        function suspend() {
            suspended = true;
            return context.view.suspendRender();
        }

        function resume(request) {
            suspended = false;
            context.view.resumeRender(request);
        }
        /*
         * Public API
         */
        function sortColumnById(id, sortOrder) {
            var column = context.columnsModel.getColumnById(id);
            if (column) {
                var request = suspend();
                sortColumn(column, sortOrder);
                resume(request);
            }
        }

        function sortColumnByIndex(idx, sortOrder) {
            var column = context.columnsModel.getColumnByIndex(idx);
            if (column) {
                var request = suspend();
                sortColumn(column, sortOrder);
                resume(request);
            }
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,

            "sortColumnById": sortColumnById,
            "sortColumnByIndex": sortColumnByIndex
        });

    }

})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "Footer": FooterPlugin
        }
    });

    function FooterPlugin(context, settings) {
        var self = this;

        /*
         * Init && destroy
         */
        function init() {
            //register plugin settings
            if (!settings.plugins.Footer) {
                settings.plugins.Footer = {
                    enabled: false
                };
            }

            context.viewModel.onCacheRowsChange.subscribe(handleDataChange);
            context.viewModel.onCacheColumnsChange.subscribe(handleDataChange);
            context.view.onInitialize.subscribe(handleModelInit);

            return self;
        }

        function destroy() {
            context.viewModel.onCacheRowsChange.unsubscribe(handleDataChange);
            context.viewModel.onCacheColumnsChange.unsubscribe(handleDataChange);
            context.view.onInitialize.unsubscribe(handleModelInit);
        }

        /*
         * Handlers
         */
        function handleModelInit() {
            if (settings.plugins.Footer.enabled === true) {
                context.view.getNode('footer').style.display = 'block';
                updateFooter(context.viewModel.getRowsTotal().count, context.viewModel.getColumnsTotal().count);
            }
        }
        function handleDataChange() {
            if (settings.plugins.Footer.enabled === true) {
                updateFooter(context.viewModel.getRowsTotal().count, context.viewModel.getColumnsTotal().count);
            }
        }

        /*
         * Other
         */
        function updateFooter(newTotalRows, newTotalColumns) {
            var rows = context.viewModel.getRows();
            if (newTotalColumns === 0 || newTotalRows === 0) {
                updateNode(0, 0, 0);
            } else if (rows.length) {
                updateNode(newTotalRows, rows[0].calcIndex, rows[rows.length - 1].calcIndex);
            }
        }

        function updateNode(totalRows, fromRow, toRow) {
            var el = context.view.getNode('footer');
            if (totalRows) {
                el.innerHTML = "Showing " + fromRow + " to " + toRow + " of  " + totalRows;
            } else {
                el.innerHTML = "No data available";
            }
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy
        });
    }
})(window.SmallGrid = window.SmallGrid || {});(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Plugins": {
            "RowSelection": RowSelectionPlugin
        }
    });

    function RowSelectionPlugin(context, settings) {
        var self = this,
            suspended = false,
            selectedIds = [],
            selectionColumn = null,
            lastFocusedId = null;
        /*
         * Init && destroy
         */
        function init() {
            //register plugin settings
            if (!settings.plugins.RowSelection) {
                settings.plugins.RowSelection = {
                    enabled: false,
                    multipleRowSelection: false//allow multiplerow selection
                };
            }

            context.view.onCellClick.subscribe(handleCellClick);
            context.view.onHeaderClick.subscribe(handleHeaderClick);
            return self;
        }

        function destroy() {
            context.view.onCellClick.unsubscribe(handleCellClick);
            context.view.onHeaderClick.unsubscribe(handleHeaderClick);
        }

        /*
         * Handlers
         */
        function handleHeaderClick(evt) {
            if (settings.plugins.RowSelection.enabled !== true) return;

            if (evt.type === "selection-checkbox" && evt.column && evt.column.headerFormatter === "SelectionCheckbox") {

                var request = suspend();

                var headerNode = context.view.getColumnNodeById(evt.column.id);
                if (headerNode) {
                    headerNode.className += ' ' + settings.cssClass.disabledColor;
                }

                if (!evt.column[evt.column.field]) {
                    selectAll(evt.column);
                } else {
                    deselectAll(evt.column);
                }

                if (headerNode) {
                    headerNode.className.replace(' ' + settings.cssClass.disabledColor,'');
                }

                resume(request);
            }
        }

        // A click inside of an open editor is not a selection: the redraw would close the list of the select and take the focus.
        function handleCellClick(evt) {
            if (settings.plugins.RowSelection.enabled !== true || isEdited(evt)) return;

            var request = suspend();
            if (evt.event.shiftKey === true && settings.plugins.RowSelection.multipleRowSelection === true && lastFocusedId && lastFocusedId !== evt.row.id) {
                selectRowsRangeById(lastFocusedId, evt.row.id);

            } else if (evt.event.ctrlKey === true) {
                if (isRowSelected(evt.row.id) === true) {
                    deselectRowById(evt.row.id);
                } else {
                    if (settings.plugins.RowSelection.multipleRowSelection === false) {
                        deselectAllRows();
                    }
                    selectRowById(evt.row.id);
                }
            } else {
                if (isRowSelected(evt.row.id) === false || selectedIds.length > 0) {
                    deselectAllRows();
                    selectRowById(evt.row.id);
                }
            }

            resume(request);

            if (evt.event.shiftKey === false) lastFocusedId = evt.row.id;
        }

        /*
         * Internal
         */
        function isEdited(evt) {
            return evt.row.editMode === true && evt.column.editMode === true;
        }

        function findSelectionColumn() {
            if (selectionColumn) {
                selectionColumn = context.columnsModel.getColumnById(selectionColumn.id);
            }

            if (!selectionColumn) {
                var columns = context.columnsModel.getColumns();
                for (var i = 0, len = columns.length; i < len; i++) {
                    if (columns[i].headerFormatter && columns[i].headerFormatter === "SelectionCheckbox") {
                        return columns[i];
                    }
                }
            }
        }

        function selectAll(column, callback) {
            context.viewModel.requestRowsCallback(function (row, idx) {

                if (typeof callback === "function") {
                    if (!callback(row, idx)) return false;
                }

                selectedIds.push(row.id);
                row.rowCssClass += (row.rowCssClass.length ? " " : "") + settings.cssClass.rowSelected;
                var rowNode = context.view.getRowNodeById(row.id);
                if (rowNode) {
                    rowNode.className = rowNode.className + ' ' + settings.cssClass.rowSelected;
                }

                if (column) {
                    row.item[column.field] = true;
                    var cell = context.view.getCellNodeById(column.id, row.id);
                    if (cell && column && column.formatter != "") {
                        cell.innerHTML = context.view.getBuilder().buildCellContentHtml(column, row);
                    }
                }
            });

            if (column && !callback) context.columnsModel.setColumnPropertyById(column.id, column.field, true);
        }

        function deselectAll(column, callback) {
            if (selectedIds.length) {

                if (selectedIds.length < 3000) {
                    for (var i = selectedIds.length - 1; i >= 0; i--) {
                        deselectRow(context.rowsModel.getRowById(selectedIds[i]), column);
                    }
                } else {

                    context.rowsModel.foreach(function (row, idx) {
                        if (typeof callback === "function") {
                            if (!callback(row, idx)) return false;
                        }

                        row.rowCssClass = row.rowCssClass.replace(' ' + settings.cssClass.rowSelected, '').replace(settings.cssClass.rowSelected, '');
                        var rowNode = context.view.getRowNodeById(row.id);
                        if (rowNode) {
                            rowNode.className = rowNode.className.replace(' ' + settings.cssClass.rowSelected, '').replace(settings.cssClass.rowSelected, '');
                        }

                        if (column) {
                            row.item[column.field] = false;
                            var cell = context.view.getCellNodeById(column.id, row.id);
                            if (cell && column && column.formatter != "") {
                                cell.innerHTML = context.view.getBuilder().buildCellContentHtml(column, row);
                            }
                        }
                    });
                }
                selectedIds = [];
                if (column) context.columnsModel.setColumnPropertyById(column.id, column.field, false);
            }
        }

        function selectRow(row, column) {
            if (row) {
                selectedIds.push(row.id);

                var rowNode = context.view.getRowNodeById(row.id);
                if (rowNode) {
                    rowNode.className = rowNode.className + ' ' + settings.cssClass.rowSelected;
                }

                context.rowsModel.setRowPropertyById(
                    row.id,
                    'rowCssClass',
                    row.rowCssClass + (row.rowCssClass.length ? " " : "") + settings.cssClass.rowSelected
                );

                if (column) {
                    row.item[column.field] = true;
                    var cell = context.view.getCellNodeById(column.id, row.id);
                    if (cell && column && column.formatter != "") {
                        cell.innerHTML = context.view.getBuilder().buildCellContentHtml(column, row);
                    }
                }
            }
        }

        function deselectRow(row, column) {
            if (row) {
                var idx = selectedIds.indexOf(row.id);
                if (idx !== -1) {
                    selectedIds.splice(idx, 1);
                }

                var rowNode = context.view.getRowNodeById(row.id);
                if (rowNode) {
                    rowNode.className = rowNode.className.replace(' ' + settings.cssClass.rowSelected, '').replace(settings.cssClass.rowSelected, '');
                }

                context.rowsModel.setRowPropertyById(
                    row.id,
                    'rowCssClass',
                    row.rowCssClass.replace(' ' + settings.cssClass.rowSelected, '').replace(settings.cssClass.rowSelected, '')
                );

                if (column) {
                    row.item[column.field] = false;
                    var cell = context.view.getCellNodeById(column.id, row.id);
                    if (cell && column && column.formatter != "") {
                        cell.innerHTML = context.view.getBuilder().buildCellContentHtml(column, row);
                    }
                }
            }
        }

        function isSuspended() {
            return suspended;
        }

        function suspend() {
            suspended = true;
            return context.view.suspendRender();
        }

        function resume(request) {
            suspended = false;
            context.view.resumeRender(request);
        }

        /*
         * Public API
         */
        function selectRowById(id) {
            var request = suspend();
            selectRow(context.rowsModel.getRowById(id), findSelectionColumn());
            resume(request);
            return self;
        }

        function deselectRowById(id) {
            var request = suspend();
            deselectRow(context.rowsModel.getRowById(id), findSelectionColumn());
            resume(request);
            return self;
        }

        function selectRowByIndex(idx) {
            var request = suspend();
            selectRow(context.rowsModel.getRowByIndex(idx), findSelectionColumn());
            resume(request);
            return self;
        }

        function deselectRowByIndex(idx) {
            var request = suspend();
            deselectRow(context.rowsModel.getRowByIndex(idx), findSelectionColumn());
            resume(request);
            return self;
        }

        function selectRowsRangeByIndex(firstIdx, lastIdx) {
            if (firstIdx > -1 && lastIdx > -1) {
                var request = suspend();

                var column = findSelectionColumn();
                var startIndex = Math.min(lastIdx, firstIdx);
                var endIndex = Math.max(lastIdx, firstIdx);

                selectAll(column, function (row, idx) {
                    return startIndex <= idx && idx <= endIndex;
                });

                resume(request);
            }
            return self;
        }

        function selectRowsRangeById(firstId, lastId) {
            var firstFocusedIndex = context.rowsModel.getRowIndexById(firstId);
            var lastFocusedIndex = context.rowsModel.getRowIndexById(lastId);
            if (firstFocusedIndex !== -1 && lastFocusedIndex !== -1) {
                var request = suspend();

                var column = findSelectionColumn();
                var startIndex = Math.min(lastFocusedIndex, firstFocusedIndex);
                var endIndex = Math.max(lastFocusedIndex, firstFocusedIndex);

                selectAll(column, function (row, idx) {
                    return startIndex <= idx && idx <= endIndex;
                });

                resume(request);
            }
        }

        function deselectRowsRangeByIndex(firstIdx, lastIdx) {
            if (firstIdx > -1 && lastIdx > -1) {
                var request = suspend();

                var column = findSelectionColumn();
                var startIndex = Math.min(lastIdx, firstIdx);
                var endIndex = Math.max(lastIdx, firstIdx);

                deselectAll(column, function (row, idx) {
                    return startIndex <= idx && idx <= endIndex;
                });

                resume(request);
            }
            return self;
        }

        function deselectRowsRangeById(firstId, lastId) {
            var firstFocusedIndex = context.rowsModel.getRowIndexById(firstId);
            var lastFocusedIndex = context.rowsModel.getRowIndexById(lastId);
            if (firstFocusedIndex !== -1 && lastFocusedIndex !== -1) {
                var request = suspend();

                var column = findSelectionColumn();
                var startIndex = Math.min(lastFocusedIndex, firstFocusedIndex);
                var endIndex = Math.max(lastFocusedIndex, firstFocusedIndex);

                deselectAll(column, function (row, idx) {
                    return startIndex <= idx && idx <= endIndex;
                });

                resume(request);
            }
        }

        function deselectAllRows() {
            var request = suspend();
            deselectAll(findSelectionColumn());
            resume(request);
            return self;
        }

        function selectAllRows() {
            var request = suspend();
            selectAll(findSelectionColumn());
            resume(request);
            return self;
        }

        function isRowSelected(id) {
            return selectedIds.indexOf(id) !== -1;
        }

        function getSelectedRowsIds() {
            return selectedIds;
        }

        SmallGrid.Dom.extend(this, {
            "init": init,
            "destroy": destroy,

            "deselectAllRows": deselectAllRows,
            "deselectRowById": deselectRowById,
            "deselectRowByIndex": deselectRowByIndex,
            "deselectRowsRangeById": deselectRowsRangeById,
            "deselectRowsRangeByIndex": deselectRowsRangeByIndex,
            "getSelectedRowsIds": getSelectedRowsIds,
            "isRowSelected": isRowSelected,
            "selectAllRows": selectAllRows,
            "selectRowById": selectRowById,
            "selectRowByIndex": selectRowByIndex,
            "selectRowsRangeById": selectRowsRangeById,
            "selectRowsRangeByIndex": selectRowsRangeByIndex
        });
    }

})(window.SmallGrid = window.SmallGrid || {});if (typeof SmallGrid === "undefined") {
    throw new Error("Small grid required to be loaded.");
}

(function (SmallGrid) {
    "use strict";
    var defaultSettings = {
        renderDelay: 0,
        showLastColumn: true,//show last column
        uidPrefix: "smallgrid_",
        maxSupportedCssHeight: undefined,//internal
        scrollbarDimensions: undefined,//internal
        cellOuterSize: undefined,//internal
        uid: undefined,//internal
        cssClass: {
            disableTextSelection: "disable-text-selection",
            disabledColor: "disabled-color",
            cell: "grid-cell",
            cellEdit: "grid-cell-edit",
            cellColumnLast: "grid-cell-column-last",
            cellRowLast: "grid-cell-row-last",
            col: "grid-col",
            collLast: "grid-coll-last",
            cursorPointer: "grid-cursor-pointer",
            cursorResize: "grid-cursor-resize disable-text-selection",
            headerCell: "grid-header-cell",
            headerCellDiv: "grid-header-cell-div",
            headerColumnName: "grid-column-name",
            headerFilter: "grid-header-filter",
            headerFilterActive: "grid-header-filter-active",
            headerResizeHandle: "grid-resizable-handle",
            headerRow: "grid-header-row",
            headerSortable: "grid-sortable",
            headerSortDown: "grid-sort-icon grid-sort-icon-desc",
            headerSortUp: "grid-sort-icon grid-sort-icon-asc",
            row: "grid-row",
            rowEven: "grid-row-even",
            rowOdd: "grid-row-odd",
            rowSelected: "grid-row-selected",
            rowValignMiddle: "grid-row-valign-middle",
            rowValignTop: "grid-row-valign-top",
            rowValignBottom: "grid-row-valign-bottom",
            rowValignBaseline: "grid-row-valign-baseline",
            cellAlignCenter: "grid-cell-align-center",
            cellAlignRight: "grid-cell-align-right"
        },
        header: {
            height: 20,
            disableTextSelection: true
        },

        columns: {
            idProperty: undefined,
            newIdType: "",//number, guid
        },
        rows: {
            disableTextSelection: false,
            idProperty: undefined,//TODO: other fields mapping
            newIdType: "",//number, guid
            valign: "" //middle, top, bottom, baseline
        },
        formatter: {
            floatFormatter: {
                decimals: 2
            },
            integerFormatter: {
                decimals: 0
            },
            moneyFormatter: {
                locales: 'en-US',
                options: {
                    currency: 'EUR',
                    style: 'currency'
                }
            },
            dateFormatter: {
                locales: 'en-GB',
                options: {}
            }
        },

        plugins: {
            AutoResize: {
                enabled: true
            },
            ColumnSort: {
                enabled: true
            },
            ColumnResize: {
                enabled: true
            },
            RowSelection: {
                enabled: true,
                multipleRowSelection: false//allow multiplerow selection
            },
            CellEdit: {
                enabled: true,
                editOnClick: false,//when true, editor loaded after click
                autoFocus: true//autofocus edited cell when scrolling
            },
            ColumnCheckbox: {
                enabled: true
            },
            ColumnFilterMenu: {
                enabled: true
            },
            ColumnPickerMenu: {
                enabled: true
            },
            Footer: {
                enabled: false
            },
            CellAlign: {
                enabled: false
            }
        }
    };

    function CreateSettings(opts) {

        var settings = SmallGrid.Dom.extend(true, {}, defaultSettings, opts || {});

        if (settings.maxSupportedCssHeight === undefined) {
            defaultSettings.maxSupportedCssHeight = settings.maxSupportedCssHeight = SmallGrid.Utils.measureMaxSupportedCssHeight();
        }

        if (settings.scrollbarDimensions === undefined) {
            defaultSettings.scrollbarDimensions = settings.scrollbarDimensions = SmallGrid.Utils.measureScrollbar();
        }

        if (settings.cellOuterSize === undefined) {
            settings.cellOuterSize = SmallGrid.Utils.measureCellDiff(settings.cssClass.cell);
        }

        if (settings.uid === undefined) {
            settings.uid = SmallGrid.Utils.createGuid();
        }

        return settings;
    }

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Settings": {
            "Create": CreateSettings,
            "Default": defaultSettings
        }
    });
})(window.SmallGrid = window.SmallGrid || {});