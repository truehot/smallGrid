(function () {
    "use strict";

    var STORAGE_KEY = "smallgrid-theme";

    var EXAMPLES = [
        {
            title: "Basic configuration",
            subtitle: "Default grid setup with virtual scrolling and automatic column sizing. Click any header to sort, drag borders to resize, or right-click a header to toggle columns."
        },
        {
            title: "Sortable columns",
            subtitle: "Click a column header to sort ascending or descending across text, numbers, dates, and currency values. Use the buttons below to toggle sorting or sort via API."
        },
        {
            title: "Filterable columns",
            subtitle: "Click the filter arrow in any column header to filter rows using one or two combined conditions (AND / OR), or apply filters programmatically through the ViewModel."
        },
        {
            title: "Custom row, column & cell styling",
            subtitle: "Assign custom CSS classes to an entire column, a specific row, or individual cells dynamically at runtime."
        },
        {
            title: "Resizable columns",
            subtitle: "Drag the right edge of any column header to resize it (Name is capped at 200 px). Toggle the trailing filler column or fit all columns to the grid width."
        },
        {
            title: "Variable row heights & column widths",
            subtitle: "Virtual scrolling over 600 rows and 49 columns with randomized dimensions. Click the buttons below to recalculate widths and heights on the fly."
        },
        {
            title: "Cell editors",
            subtitle: "Double-click a cell to edit text, integers, floats, checkboxes, or select options (Enter saves, Esc cancels). Row 2 is marked read-only."
        },
        {
            title: "100,000 rows",
            subtitle: "High-volume virtual scrolling rendering only visible rows and columns. Click the button below to append another 100,000 rows smoothly."
        },
        {
            title: "Cell & row alignment",
            subtitle: "Configure horizontal alignment (left, center, right) per column and vertical alignment (top, middle, baseline, bottom) per row."
        },
        {
            title: "Row selection",
            subtitle: "Click a row to select it. Enable multiple selection to use Ctrl+click or Shift+click, or show the selection checkbox column to select all rows from the header."
        },
        {
            title: "Multiple grids on one page",
            subtitle: "Four independent grid instances sharing one page, each with its own models, plugins, and lifecycle (destroy, clear, and reload)."
        },
        {
            title: "Dynamic rows & columns (CRUD)",
            subtitle: "Insert, update, and delete rows or columns dynamically through getRowsModel() and getColumnsModel()."
        },
        {
            title: "Column picker",
            subtitle: "Right-click any column header to show or hide columns interactively, or control visibility through the ColumnPickerMenu plugin API."
        },
        {
            title: "Checkbox column",
            subtitle: "Click the header checkbox to toggle every row at once, click individual cells to toggle single values, or run batch operations via ColumnCheckbox."
        },
        {
            title: "Footer bar",
            subtitle: "Enable the Footer plugin to display the visible row range and total count, updating automatically on scroll, filter, and data changes."
        },
        {
            title: "Cell & header formatters",
            subtitle: "Combine built-in formatters (Date, Money, Float, Radio, Checkbox, Star header) with custom HTML formatters such as links, status badges, and progress bars."
        },
        {
            title: "Grid events",
            subtitle: "Subscribe to view and plugin events (cell click, double-click, header click, column resize, cell edit, and scroll) and inspect the live event log below."
        },
        {
            title: "Themes & custom colors",
            subtitle: "Mix light and dark grids on the same page using .grid-theme-light / .grid-theme-dark, or customize colors with --sg-* CSS variables."
        }
    ];

    var SUN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>';
    var MOON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';

    // Reads saved theme or falls back to the OS preference.
    function getInitialTheme() {
        try {
            var saved = window.localStorage.getItem(STORAGE_KEY);
            if (saved === "dark" || saved === "light") return saved;
        } catch (e) {}
        if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
            return "dark";
        }
        return "light";
    }

    // Applies the theme attribute and persists the choice when storage is available.
    function applyTheme(theme, persist) {
        document.documentElement.setAttribute("data-theme", theme);
        if (persist) {
            try {
                window.localStorage.setItem(STORAGE_KEY, theme);
            } catch (e) {}
        }
        var buttons = document.querySelectorAll(".theme-switcher-btn");
        for (var i = 0; i < buttons.length; i++) {
            var active = buttons[i].getAttribute("data-theme-value") === theme;
            buttons[i].classList.toggle("is-active", active);
            buttons[i].setAttribute("aria-pressed", active ? "true" : "false");
        }
    }

    function createThemeSwitcher(currentTheme) {
        var group = document.createElement("div");
        group.className = "theme-switcher";
        group.setAttribute("role", "group");
        group.setAttribute("aria-label", "Theme");
        group.innerHTML =
            '<button type="button" class="theme-switcher-btn" data-theme-value="light">' + SUN_ICON + '<span>Light</span></button>' +
            '<button type="button" class="theme-switcher-btn" data-theme-value="dark">' + MOON_ICON + '<span>Dark</span></button>';

        group.addEventListener("click", function (evt) {
            var btn = evt.target.closest(".theme-switcher-btn");
            if (btn) {
                applyTheme(btn.getAttribute("data-theme-value"), true);
            }
        });

        var buttons = group.querySelectorAll(".theme-switcher-btn");
        for (var i = 0; i < buttons.length; i++) {
            var active = buttons[i].getAttribute("data-theme-value") === currentTheme;
            buttons[i].classList.toggle("is-active", active);
            buttons[i].setAttribute("aria-pressed", active ? "true" : "false");
        }
        return group;
    }

    function padIndex(n) {
        return n < 10 ? "0" + n : "" + n;
    }

    var currentTheme = getInitialTheme();
    applyTheme(currentTheme, false);

    document.addEventListener("DOMContentLoaded", function () {
        var match = document.location.href.match(/[^\/?#]+(?=[?#]|$)/);
        var activeFile = match ? match[0] : "";
        var activeExample = null;

        var sidebar = document.createElement("aside");
        sidebar.className = "sidebar";

        var header = document.createElement("div");
        header.className = "sidebar-header";
        header.innerHTML =
            '<div class="sidebar-brand">' +
            '<span class="sidebar-title">SmallGrid</span>' +
            '<span class="sidebar-badge">v0.7</span>' +
            '</div>';
        header.appendChild(createThemeSwitcher(currentTheme));
        sidebar.appendChild(header);

        var ul = document.createElement("ul");
        ul.className = "menu";

        for (var i = 0; i < EXAMPLES.length; i++) {
            var file = "example" + (i + 1) + ".html";
            var isActive = file === activeFile;
            if (isActive) activeExample = EXAMPLES[i];
            ul.insertAdjacentHTML(
                "beforeend",
                '<li><a href="' + file + '"' + (isActive ? ' class="active"' : "") + '>' +
                '<span class="menu-index">' + padIndex(i + 1) + '</span>' +
                '<span>' + EXAMPLES[i].title + '</span>' +
                '</a></li>'
            );
        }
        sidebar.appendChild(ul);
        document.body.insertBefore(sidebar, document.body.firstChild);

        var content = document.querySelector("body > div");
        if (content) {
            content.classList.add("example-main");
            var pageHeader = document.createElement("header");
            pageHeader.className = "page-header";
            var titleText = activeExample ? activeExample.title : document.title;
            var subtitleText = activeExample ? activeExample.subtitle : "";
            pageHeader.innerHTML =
                '<h1 class="page-title">' + titleText + '</h1>' +
                (subtitleText ? '<p class="page-subtitle">' + subtitleText + '</p>' : "");
            content.insertBefore(pageHeader, content.firstChild);
        }
    });
})();
