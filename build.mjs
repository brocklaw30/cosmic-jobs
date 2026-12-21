// Bundles everything into one index.html, which is all you need to host.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const out = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022' });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
writeFileSync('index.html', readFileSync('src/template.html', 'utf8').replace('/*BUNDLE*/', () => js));
console.log('index.html', (js.length / 1024).toFixed(0) + ' KB');
