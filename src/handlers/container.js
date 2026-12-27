(function (SmallGrid) {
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
