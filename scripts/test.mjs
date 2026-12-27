// Runs QUnit suites in headless Chrome against normal, minified, and standalone core bundles.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(import.meta.dirname, '..');

// Serves the requested test page while swapping its default script and stylesheet for the bundles under test.
async function run(browser, { pagePath, pageScript, pageStyles, scriptBundle, stylesBundle }) {
    const page = await browser.newPage();
    const errors = [];
    let scriptServed = false;
    let stylesServed = false;

    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('requestfailed', (request) => errors.push(`Not loaded: ${request.url()}`));

    await page.setRequestInterception(true);
    page.on('request', (request) => {
        if (request.url().endsWith(`/${pageScript}`)) {
            scriptServed = true;
            request.respond({
                contentType: 'text/javascript; charset=utf-8',
                body: readFileSync(join(root, scriptBundle), 'utf8')
            });
        } else if (request.url().endsWith(`/${pageStyles}`)) {
            stylesServed = true;
            request.respond({
                contentType: 'text/css; charset=utf-8',
                body: readFileSync(join(root, stylesBundle), 'utf8')
            });
        } else {
            request.continue();
        }
    });

    await page.goto(pathToFileURL(join(root, pagePath)).href);
    await page.waitForSelector('#qunit-testresult .total', { timeout: 60000 });

    const { passed, total, failures } = await page.evaluate(() => {
        const text = (node, selector) => node.querySelector(selector)?.textContent ?? '';
        const count = (name) => Number(text(document, `#qunit-testresult .${name}`));
        return {
            passed: count('passed'),
            total: count('total'),
            failures: [...document.querySelectorAll('#qunit-tests > li.fail')].map((test) => ({
                name: `${text(test, '.module-name')}: ${text(test, '.test-name')}`,
                asserts: [...test.querySelectorAll('.qunit-assert-list > li.fail')].map((assert) =>
                    ['.test-message', '.test-expected', '.test-actual', '.test-source']
                        .map((selector) => text(assert, selector).trim())
                        .filter(Boolean)
                        .join('\n      '))
            }))
        };
    });
    await page.close();

    if (!scriptServed) errors.push(`The test page did not load ${pageScript}`);
    if (!stylesServed) errors.push(`The test page did not load ${pageStyles}`);
    if (total === 0) errors.push('No assertions were run');

    console.log(`${scriptBundle} + ${stylesBundle}: ${passed} of ${total} assertions passed`);
    for (const { name, asserts } of failures) {
        console.error(`  FAIL ${name}`);
        asserts.forEach((assert) => console.error(`    - ${assert}`));
    }
    errors.forEach((error) => console.error(`  ERROR ${error}`));

    return passed === total && failures.length === 0 && errors.length === 0;
}

const suites = [
    { pagePath: 'tests/index.html', pageScript: 'dist/small.grid.all.js', pageStyles: 'dist/styles.all.css', scriptBundle: 'dist/small.grid.all.js', stylesBundle: 'dist/styles.all.css' },
    { pagePath: 'tests/index.html', pageScript: 'dist/small.grid.all.js', pageStyles: 'dist/styles.all.css', scriptBundle: 'dist/small.grid.all.min.js', stylesBundle: 'dist/styles.all.min.css' },
    { pagePath: 'tests/core.html', pageScript: 'dist/small.grid.core.js', pageStyles: 'dist/styles.all.css', scriptBundle: 'dist/small.grid.core.js', stylesBundle: 'dist/styles.all.css' },
    { pagePath: 'tests/core.html', pageScript: 'dist/small.grid.core.js', pageStyles: 'dist/styles.all.css', scriptBundle: 'dist/small.grid.core.min.js', stylesBundle: 'dist/styles.all.min.css' }
];

// Puppeteer hides scrollbars by default, then the grid measures them as 0 and never takes them into account.
const browser = await puppeteer.launch({ channel: 'chrome', ignoreDefaultArgs: ['--hide-scrollbars'] });
try {
    for (const suite of suites) {
        if (!await run(browser, suite)) process.exitCode = 1;
    }
} finally {
    await browser.close();
}
