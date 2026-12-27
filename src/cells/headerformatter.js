(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Cell": {
            "HeaderFormatter": {
                "Default": defaultFormatter,
                "Checkbox": checkboxFormatter,
                "SelectionCheckbox": selectionCheckboxFormatter,
                "Star": starFormatter
            }
        }
    });

    function defaultFormatter(column, settings) {
        return SmallGrid.Utils.escapeHtml(column.name);
    }

    function checkboxFormatter(column, settings) {
        return column[column.field] ? "<i class='grid-icon grid-icon-checkbox-checked' data-click-type='checkbox'></i>" : "<i class='grid-icon grid-icon-checkbox' data-click-type='checkbox'></i>";
    }

    function selectionCheckboxFormatter(column, settings) {
        return column[column.field] ? "<i class='grid-icon grid-icon-checkbox-checked' data-click-type='selection-checkbox'></i>" : "<i class='grid-icon grid-icon-checkbox' data-click-type='selection-checkbox'></i>";
    }

    function starFormatter(column, settings) {
        return column[column.field] ? "<i class='grid-icon grid-icon-star-checked' data-click-type='star'></i>" : "<i class='grid-icon grid-icon-star' data-click-type='star'></i>";
    }


})(window.SmallGrid = window.SmallGrid || {});