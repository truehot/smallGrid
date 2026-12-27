(function (SmallGrid) {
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

})(window.SmallGrid = window.SmallGrid || {});