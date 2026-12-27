// Builds the bundles in dist/ from src/.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { minify } from 'terser';

const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');

// New files in a source folder are picked up automatically, in alphabetical order.
const scriptsIn = (dir) => readdirSync(join(root, dir))
    .filter((name) => name.endsWith('.js'))
    .sort()
    .map((name) => `${dir}/${name}`);

const concat = (files, separator = '') => files.map((file) => readFileSync(join(root, file), 'utf8')).join(separator);

function write(name, content) {
    mkdirSync(dist, { recursive: true });
    writeFileSync(join(dist, name), content);
    console.log(`dist/${name}  ${(Buffer.byteLength(content) / 1024).toFixed(1)} KB`);
}

// Strips comments and unnecessary whitespace from CSS while keeping quoted strings intact.
function minifyCss(source) {
    const strings = [];
    const masked = source.replace(/(["'])(?:\\.|(?!\1)[^\\\r\n])*\1|\/\*[\s\S]*?\*\//g, (match) => {
        if (match.startsWith('/*')) return '';
        strings.push(match);
        return `\0S${strings.length - 1}\0`;
    });
    const compact = masked
        .replace(/\s+/g, ' ')
        .replace(/\s*([{};,>~])\s*/g, '$1')
        .replace(/:\s+/g, ':')
        .replace(/;}/g, '}')
        .trim();
    return compact.replace(/\0S(\d+)\0/g, (_, index) => strings[Number(index)]);
}

async function buildScript(name, files) {
    const source = concat(files);
    const { code } = await minify({ [`${name}.js`]: source }, { ecma: 5 });
    write(`${name}.js`, source);
    write(`${name}.min.js`, code);
}

function buildStyles(name, files) {
    const source = concat(files, '\n');
    write(`${name}.css`, source);
    write(`${name}.min.css`, minifyCss(source));
}

// src/common/dom.js has to be the first one: the other files use it while they are being loaded.
const dom = 'src/common/dom.js';
const coreDirs = ['src/common', 'src/data', 'src/query', 'src/view', 'src/handlers', 'src/cells'];
const core = [
    dom,
    ...coreDirs.flatMap(scriptsIn).filter((file) => file !== dom),
    'src/grid.js',
    'src/plugins.js'
];
const plugins = scriptsIn('src/plugins');

// src/settings.js checks that SmallGrid is already defined, so it has to be the last one.
await buildScript('small.grid.core', [...core, 'src/settings.js']);
await buildScript('small.grid.all', [...core, ...plugins, 'src/settings.js']);
buildStyles('styles.all', ['src/styles/theme.css', 'src/styles/common.css', 'src/styles/plugins.css', 'src/styles/icons.css']);
