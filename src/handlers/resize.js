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

})(window.SmallGrid = window.SmallGrid || {});