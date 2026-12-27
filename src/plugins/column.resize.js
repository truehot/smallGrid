(function (SmallGrid) {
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
})(window.SmallGrid = window.SmallGrid || {});