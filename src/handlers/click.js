(function (SmallGrid) {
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

})(window.SmallGrid = window.SmallGrid || {});