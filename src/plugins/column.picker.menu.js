(function (SmallGrid) {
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

})(window.SmallGrid = window.SmallGrid || {});