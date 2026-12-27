// Repeats the same user actions in all examples from the baseline commit (optional argument) and from the working folder, and compares the grids.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';

const root = join(import.meta.dirname, '..');
const baseline = process.argv[2] ?? '3360901';
const examples = Array.from({ length: 14 }, (_, i) => `example${i + 1}.html`);
// Longer than the delays inside the grid: render 187 ms, scroll stop 300 ms.
const settleTime = 450;

// The icons used to come from the Font Awesome classes.
const iconClasses = {
    'fa fa-check-square-o': 'grid-icon grid-icon-checkbox-checked',
    'fa fa-square-o': 'grid-icon grid-icon-checkbox',
    'fa fa-dot-circle-o': 'grid-icon grid-icon-radio-checked',
    'fa fa-circle-o': 'grid-icon grid-icon-radio',
    'fa fa-star-o': 'grid-icon grid-icon-star',
    'fa fa-star': 'grid-icon grid-icon-star-checked'
};

// Intended changes are applied to the old version too: the css icons, and the field instead of "undefined" in the column menu.
const intendedChanges = {
    'small.grid.all.min.js': (text) => text
        .replace(/fa fa-[a-z-]+/g, (name) => iconClasses[name])
        .replace('t[i].name+"</label>', '(t[i].name||t[i].field)+"</label>'),
    'styles.all.css': (text) => `${text}\n${readFileSync(join(root, 'src/styles/icons.css'), 'utf8')}`
};

function readBaseline(path) {
    const content = execFileSync('git', ['show', `${baseline}:${path}`], { cwd: root, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
    return intendedChanges[path] ? intendedChanges[path](content.toString()) : content;
}

const readers = {
    baseline: readBaseline,
    current: (path) => readFileSync(join(root, path))
};

const contentTypes = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const cache = new Map();

// Serves /baseline/<path> and /current/<path>.
const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const [, version, ...rest] = pathname.split('/');
    try {
        if (!cache.has(pathname)) cache.set(pathname, readers[version](rest.join('/')));
        response.setHeader('content-type', `${contentTypes[extname(pathname)] ?? 'application/octet-stream'}; charset=utf-8`);
        response.end(cache.get(pathname));
    } catch {
        response.statusCode = 404;
        response.end();
    }
});

// The functions below are executed on the page.

// The random numbers start again before the code of the page: jQuery in the old version takes one while it is being loaded.
function prepare() {
    let seed = 1;
    Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    document.addEventListener('DOMContentLoaded', () => { seed = 1; });
}

// Skips the invisible element that loaded the icon font in the old version.
function takeSnapshot() {
    const lines = [];
    const round = (number) => Math.round(number * 100) / 100;
    const sorted = (text, separator) => text.split(separator).map((part) => part.trim()).filter(Boolean).sort().join(separator);

    function add(element, depth) {
        if (element.className === 'grid-preload-font') return;
        const rect = element.getBoundingClientRect();
        const attributes = [...element.attributes].map(({ name, value }) => {
            if (name === 'class') return `class=${sorted(value, ' ')}`;
            if (name === 'style') return `style=${sorted(value, ';')}`;
            return `${name}=${value}`;
        }).filter((attribute) => !/^(class|style)=$/.test(attribute)).sort();
        const state = ['value', 'checked', 'disabled', 'selectedIndex'].filter((name) => /^(INPUT|SELECT)$/.test(element.tagName) && name in element).map((name) => `${name}:${element[name]}`);
        const text = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.data).join('|');
        const focus = element === document.activeElement ? ['focused'] : [];

        lines.push([
            '  '.repeat(depth) + element.tagName, ...attributes, ...state, ...focus,
            `[${[rect.left, rect.top, rect.width, rect.height].map(round)}]`,
            `scroll:${element.scrollLeft},${element.scrollTop}`, JSON.stringify(text)
        ].join(' '));
        for (const child of element.children) add(child, depth + 1);
    }

    const allGridsOfPage = document.querySelectorAll('[class*="small-grid"]');
    allGridsOfPage.forEach((grid) => add(grid, 0));
    return lines.join('\n').replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, 'GUID');
}

function countButtons() {
    return document.querySelectorAll('.additional-actions button, .additional-actions input').length;
}

function act(action) {
    const grid = document.querySelector('.small-grid');
    const fire = (target, type, options) => target?.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...options }));
    const at = (target, x = 5, y = 5) => {
        const rect = target?.getBoundingClientRect();
        return { clientX: rect?.left + x, clientY: rect?.top + y };
    };
    const header = grid.querySelectorAll('.grid-header-table td');
    const cell = grid.querySelector('.grid-content-table tbody')?.rows[1]?.cells;

    const actions = {
        'scroll': () => grid.querySelector('.grid-content')?.scrollTo(150, 300),
        'scroll back': () => grid.querySelector('.grid-content')?.scrollTo(0, 0),
        'sort': () => fire(header[1]?.querySelector('.grid-column-name'), 'click'),
        'resize column': () => {
            const handle = header[0]?.querySelector('.grid-resizable-handle');
            const place = at(handle, 0, 0);
            fire(handle, 'mousedown', place);
            fire(document.body, 'mousemove', { ...place, clientX: place.clientX + 37 });
        },
        'resize column end': () => fire(document.body, 'mouseup'),
        'select row': () => fire(cell?.[1], 'click'),
        'edit cell': () => fire(cell?.[2], 'dblclick'),
        'apply edit': () => {
            const field = grid.querySelector('.grid-content-table input, .grid-content-table select');
            if (field) field.value = field.tagName === 'SELECT' ? field.options[0]?.value : '42';
            field?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: 13 }));
        },
        'column menu': () => fire(header[1], 'contextmenu', at(header[1])),
        'hide column': () => grid.querySelectorAll('.grid-columnpicker-menu input')[2]?.click(),
        'filter menu': () => fire(grid.querySelector('.grid-header-filter'), 'click'),
        'apply filter': () => {
            const field = grid.querySelector('.grid-header-menu [name="value1"]');
            if (field) field.value = 'a';
            grid.querySelector('.grid-header-menu .btn-submit')?.click();
        }
    };

    if (typeof action === 'string') actions[action]();
    else document.querySelectorAll('.additional-actions button, .additional-actions input')[action].click();
}

const actionNames = ['scroll', 'scroll back', 'sort', 'resize column', 'resize column end', 'select row', 'edit cell', 'apply edit', 'column menu', 'hide column', 'filter menu', 'apply filter'];

// Every run has its own context to keep the focus, and no access to the internet, where the icon fonts are.
async function record(browser, origin, version, example) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    await page.emulateFocusedPage(true);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.setRequestInterception(true);
    page.on('request', (request) => request.url().startsWith(origin) ? request.continue() : request.abort());

    await page.evaluateOnNewDocument(prepare);
    await page.goto(`${origin}/${version}/examples/${example}`);
    await page.waitForSelector('.small-grid .grid-content-table td');

    const steps = [];
    const snapshot = async (name) => {
        await new Promise((resolve) => setTimeout(resolve, settleTime));
        steps.push({ name, grid: await page.evaluate(takeSnapshot), errors: errors.splice(0) });
    };

    await snapshot('start');
    for (const name of actionNames) {
        await page.evaluate(act, name);
        await snapshot(name);
    }
    const buttons = await page.evaluate(countButtons);
    for (let i = 0; i < buttons; i++) {
        await page.evaluate(act, i);
        await snapshot(`button ${i + 1}`);
    }

    await context.close();
    return steps;
}

function firstDifference(before, after) {
    const [a, b] = [before.split('\n'), after.split('\n')];
    const index = a.findIndex((line, i) => line !== b[i]);
    const at = index === -1 ? a.length : index;
    return `line ${at + 1}\n      before: ${a[at]?.trim()}\n      now:    ${b[at]?.trim()}`;
}

async function compare(browser, origin, example) {
    const [before, after] = await Promise.all(['baseline', 'current'].map((version) => record(browser, origin, version, example)));
    const problems = [];
    if (before.length !== after.length) problems.push(`different number of steps: ${before.length} and ${after.length}`);

    before.forEach((step, i) => {
        if (!after[i]) return;
        if (step.grid !== after[i].grid) problems.push(`${step.name}: ${firstDifference(step.grid, after[i].grid)}`);
        if (String(step.errors) !== String(after[i].errors)) problems.push(`${step.name}: errors\n      before: ${step.errors}\n      now:    ${after[i].errors}`);
    });

    const changes = before.filter((step, i) => i > 0 && step.grid !== before[i - 1].grid).length;
    return { example, steps: before.length, changes, problems };
}

// Fails at once when there is no such commit.
readers.baseline('package.json');
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await puppeteer.launch({ channel: 'chrome', ignoreDefaultArgs: ['--hide-scrollbars'] });

try {
    const queue = [...examples];
    const results = [];
    await Promise.all(Array.from({ length: 5 }, async () => {
        while (queue.length) results.push(await compare(browser, origin, queue.shift()));
    }));

    results.sort((a, b) => examples.indexOf(a.example) - examples.indexOf(b.example));
    for (const { example, steps, changes, problems } of results) {
        console.log(`${problems.length ? 'DIFFERENT' : 'same     '} ${example}: ${steps} steps, ${changes} of them changed the grid`);
        problems.slice(0, 3).forEach((problem) => console.error(`    ${problem}`));
        if (problems.length) process.exitCode = 1;
    }
} finally {
    await browser.close();
    server.close();
}
