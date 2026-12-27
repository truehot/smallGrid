(function (SmallGrid) {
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
})(window.SmallGrid = window.SmallGrid || {});