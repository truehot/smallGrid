(function (SmallGrid) {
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

})(window.SmallGrid = window.SmallGrid || {});