(function (SmallGrid) {
    "use strict";

    SmallGrid.Dom.extend(true, SmallGrid, {
        "Query": {
            "Row": {
                "Request": Request,
                "Create": CreateRequest
            }
        }
    });

    function Request(dataModel) {

        // Loose equality on purpose: the menu gives strings, the rows can have numbers.
        var conditions = {
            'eq': function (data, value) {
                return data == value;
            },
            'neq': function (data, value) {
                return data != value;
            },
            'startsWith': function (data, value) {
                return ('' + data).indexOf(value) === 0;
            },
            'endsWith': function (data, value) {
                var text = '' + data;
                return text.indexOf(value, text.length - ('' + value).length) !== -1;
            },
            'contains': function (data, value) {
                return ('' + data).indexOf(value) !== -1;
            },
            'doesNotContain': function (data, value) {
                return ('' + data).indexOf(value) === -1;
            }
        };

        // Splits the conditions by "or"; inside of a group all of them have to match.
        function getConditionGroups(queries) {
            var groups = [[]];
            for (var i = 0; i < queries.length; i++) {
                if (queries[i].action === 'or') {
                    groups.push([]);
                } else if (conditions.hasOwnProperty(queries[i].action)) {
                    groups[groups.length - 1].push(queries[i]);
                }
            }
            return groups.filter(function (group) {
                return group.length > 0;
            });
        }

        function isMatched(data, groups) {
            return groups.some(function (group) {
                return group.every(function (query) {
                    return conditions[query.action](data, query.value);
                });
            });
        }

        // Returns undefined when there is nothing to filter by.
        function getFilterFunc(filters) {
            var rules = (filters || []).map(function (filter) {
                return { field: filter.getField(), groups: getConditionGroups(filter.get()) };
            }).filter(function (rule) {
                return rule.groups.length > 0;
            });

            if (rules.length) {
                return function (row) {
                    return rules.every(function (rule) {
                        return isMatched(row.item[rule.field], rule.groups);
                    });
                };
            }
        }

        function rowsRangeByHeight(center, height, outerHeight, filter) {
            var calcHeight = 0, inRange = false, min = center - height - outerHeight, max = center + 2 * height + outerHeight, filterIndex = 0;
            return function (item, index, array) {
                if (filter && (filter(item) === false) || (item.hidden === true)) return false;
                filterIndex++;

                inRange = min <= calcHeight && calcHeight <= max;
                calcHeight += outerHeight + item.height;

                if (inRange || (min <= calcHeight && calcHeight <= max)) {
                    item.calcHeight = calcHeight;
                    item.calcIndex = filterIndex;
                    return true;
                }

                return false;
            };
        }

        /* 
         * Public API
         */
        function getRowsCallback(callback, filters) {
            if (callback && typeof callback === "function") {
                var filter = getFilterFunc(filters);
                dataModel.foreach(function (item, index, array) {
                    if (filter && (filter(item) === false) || (item.hidden === true)) return false;
                    return callback(item, index, array);
                });
            }
        }

        function getRowsInRange(top, height, outerHeight, sorters, filters) {
            for (var i = 0; i < sorters.length; i++) {
                dataModel.sort(
                    SmallGrid.Column.Comparer[sorters[i].getSortComparer()]({
                        "sortOrder": sorters[i].getSortOrder(),
                        "field": sorters[i].getField()
                    })
                );
            }

            return dataModel.filter(rowsRangeByHeight(top, height, outerHeight, getFilterFunc(filters)));
        }

        function getRowsTotal(height, filters) {
            var total = {
                height: 0,
                count: 0
            };
            var rows = dataModel.getRows();
            var filter = getFilterFunc(filters);

            for (var i = 0; i < rows.length; i++) {
                if ((filter && (filter(rows[i]) === false)) || (rows[i].hidden === true)) continue;
                total.height += rows[i].height + height;
                total.count++;
            }
            return total;
        }

        SmallGrid.Dom.extend(this, {
            "getRowsInRange": getRowsInRange,
            "getRowsCallback": getRowsCallback,
            "getRowsTotal": getRowsTotal
        });
    }

    function CreateRequest(dataModel) {
        if (dataModel instanceof SmallGrid.Row.Model === false) {
            throw new TypeError("Rows model is not defined.");
        }

        return new SmallGrid.Query.Row.Request(dataModel);
    }

})(window.SmallGrid = window.SmallGrid || {});