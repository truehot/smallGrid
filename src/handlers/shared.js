(function (SmallGrid) {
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

})(window.SmallGrid = window.SmallGrid || {});