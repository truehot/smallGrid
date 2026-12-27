# SmallGrid

SmallGrid is javascript component for displaying tabular data.

## Demo (beta)

> [Demo link](https://truehot.github.io/smallGrid/examples/example1.html).

## Requires

No runtime dependencies.

## Browser Support

- Chrome 88+ ✔
- Microsoft Edge 88+ ✔
- Firefox 78+ ✔
- Safari 14+ ✔

## Installation

Include necessary JS and CSS files

<!-- -->

    <link rel="stylesheet" href="dist/styles.all.min.css" type="text/css" />
    <script src="dist/small.grid.all.min.js"></script>

## Themes

Light theme is used by default. Enable dark theme globally with `data-theme="dark"` on `<html>` or `<body>`, or on a specific grid container with the `.grid-theme-dark` class (and `.grid-theme-light` to override). Base colors are defined as CSS custom properties (`--sg-*`) in `src/styles/theme.css`.

## Usage

Example code:

    document.addEventListener("DOMContentLoaded", function () {
        var columns = [{ 'name': "Name", 'field': "task1", 'width': 100 }];
        var items = [{ "task1": "Eric", "task2": "Ball", "task3": "Tallinn", "task4": "1232", "task5": "1111111" }];
        var grid = new SmallGrid.Grid.Create(document.querySelector(".small-grid"), items, columns);
    });

The container is an element or a CSS selector that matches one element. It can be hidden when the grid is created: the grid measures it again as soon as it is shown. In browsers without `ResizeObserver` call `grid.getView().resize().render()` after that.

## Cell formatters

A formatter returns HTML, so it can be used as a cell template. The built-in formatters escape the data, in your own formatter do it with `SmallGrid.Utils.escapeHtml()`:

    SmallGrid.Cell.Formatter.Link = function (value, column, row, settings) {
        return "<a href='/users/" + encodeURIComponent(row.item.id) + "'>" + SmallGrid.Utils.escapeHtml(value) + "</a>";
    };
    var columns = [{ 'name': "User", 'field': "user", 'width': 100, 'formatter': "Link" }];

A column with an empty `formatter` shows the value as HTML without escaping. Use it only for data you trust. The same goes for `headerFormatter` and the column name.

## Upgrading to 0.7.0

The grid does not use jQuery any more. If the page itself needs jQuery, keep including it. A jQuery object with one element still works as the container.

- `view.getNode()` and `windowManager.getWindow().container` return an element instead of a jQuery object. Use `querySelectorAll()` or wrap the element in `$()`.
- `evt.event` is the browser event: use `evt.event` instead of `evt.event.originalEvent`. `evt.cellElement` in the column resize events is an element.
- `Grid.Create()` accepts CSS selectors only. jQuery extensions such as `.grid:first` do not work.
- `$(window).trigger("resize")` does not reach the grid. Call `grid.getView().resize()` or `window.dispatchEvent(new Event("resize"))`.
- In the Select editor `setValue(true)` selects the option with the value `"true"`, and an array of several values clears the selection.
- The Select formatter, the Select editor and the column menu show their data as text. HTML in it is not rendered any more, use your own formatter for it.
- Font Awesome is not needed any more, the icons are a part of `dist/styles.all.css`. The classes `fa fa-...` in the cells are replaced with `grid-icon grid-icon-...`, see `src/styles/icons.css`. If your own formatters use Font Awesome, keep including it.
- Compiled bundles moved from the repository root into `dist/` (`dist/small.grid.all.min.js`, `dist/small.grid.core.min.js`, `dist/styles.all.min.css`, and their unminified counterparts).
- A subscriber of an event can be an `async` function. Such subscribers used to be skipped.

## What is done

- [x] Rows virtualization
- [x] Columns virtualization
- [x] Cell formatters
- [x] View events
- [x] Support for different row height
- [x] Plugins support
- [x] Sorting (plugin)
- [x] Filtering (plugin)
- [x] Column resizing (plugin)
- [x] Row selection (plugin)
- [x] Column checkbox (plugin)
- [x] Cell editors (plugin)
- [x] Vertical/Horizontal cell alignment (plugin)
- [x] Grid footer (plugin)
- [x] Checkbox column (plugin)
- [x] Auto resize columns (plugin)

## Planning

- [ ] Editor validators
- [ ] Keyboard support (navigation)
- [ ] Row details 
- [ ] Frozen columns
- [ ] Column types
- [ ] Fullscreen support
- [ ] Cell templates
- [ ] Grouping

## Development

Requires Node.js 22.12+ and Google Chrome.

    npm install
    npm run build
    npm test

- `npm run build` creates `dist/small.grid.core.js`, `dist/small.grid.all.js`, their `.min.js` versions, `dist/styles.all.css`, and `dist/styles.all.min.css`. Edit the files in `src/`, not the bundles in `dist/`.
- `npm test` runs the build, then the tests in headless Chrome, against both `dist/small.grid.all.js` + `dist/styles.all.css`, `dist/small.grid.all.min.js` + `dist/styles.all.min.css`, and the standalone core bundles `dist/small.grid.core.js` / `dist/small.grid.core.min.js`.
- `npm run test:examples` repeats the same user actions in all examples on the old version from git and on the current one, and compares the grids. Use `npm run test:examples -- <commit>` to choose the old version.

To debug a test, open `tests/index.html` (or `tests/core.html` for the standalone core) in a browser. It uses the bundles in `dist/`, so run the build first.

## Contributing

1. Fork it!
2. Create your feature branch: `git checkout -b my-new-feature`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin my-new-feature`
5. Submit a pull request

## Contact

For questions about smallGrid, you can write me smallgridinfo@gmail.com or open an issue

## License

[MIT License](https://github.com/truehot/smallGrid/blob/master/LICENSE.txt)
