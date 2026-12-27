(function (SmallGrid) {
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

})(window.SmallGrid = window.SmallGrid || {});