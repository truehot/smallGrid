(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Cell": {
            "Formatter": {
                "Checkbox": checkboxFormatter,
                "Date": dateFormatter,
                "Default": defaultFormatter,
                "Float": floatFormatter,
                "Integer": integerFormatter,
                "Money": moneyFormatter,
                "Select": selectFormatter,
                "None": defaultFormatter,
                "Radio": radioFormatter,
                "Text": defaultFormatter
            }
        }
    });

    function defaultFormatter(value, column, row, settings) {
        return SmallGrid.Utils.escapeHtml(value);
    }

    function checkboxFormatter(value, column, row, settings) {
        return value ? "<i class='grid-icon grid-icon-checkbox-checked'></i>" : "<i class='grid-icon grid-icon-checkbox'></i>";
    }

    function radioFormatter(value, column, row, settings) {
        return value ? "<i class='grid-icon grid-icon-radio-checked'></i>" : "<i class='grid-icon grid-icon-radio'></i>";
    }

    function floatFormatter(value, column, row, settings) {
        return (parseFloat(value) || 0).toFixed(settings.formatter.floatFormatter.decimals).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    }

    function integerFormatter(value, column, row, settings) {
        return (parseInt(value, 10) || 0).toFixed(settings.formatter.integerFormatter.decimals).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    }

    function moneyFormatter(value, column, row, settings) {
        value = +value;
        if (!isNaN(value)) {
            return new Intl.NumberFormat(settings.formatter.moneyFormatter.locales, settings.formatter.moneyFormatter.options).format(value);
        }
        return defaultFormatter(value, column, row, settings);
    }

    function dateFormatter(value, column, row, settings) {
        var date = value instanceof Date ? value : Date.parse(value);

        if (!isNaN(date)) {
            return new Intl.DateTimeFormat(settings.formatter.dateFormatter.locales, settings.formatter.dateFormatter.options).format(date);
        }

        return defaultFormatter(value, column, row, settings);
    }

    function selectFormatter(value, column, row, settings) {
        return SmallGrid.Utils.escapeHtml(value instanceof Object ? value.text : value);
    }

})(window.SmallGrid = window.SmallGrid || {});