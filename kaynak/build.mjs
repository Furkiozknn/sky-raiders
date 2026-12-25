// Tek dosyalık index.html üretir.
// Kullanım: node build.mjs <node_modules klasörü> [--dev]
//   node_modules içinde yalnız "three" (0.188.x) ve "esbuild" gerekir.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const here = dirname(fileURLToPath(import.meta.url)), nm = resolve(process.argv[2] || join(here, 'node_modules')), dev = process.argv.includes('--dev');
const esbuild = createRequire(pathToFileURL(join(nm, 'x.js')))('esbuild');
const r = f => readFileSync(join(here, f), 'utf8'), b64 = f => readFileSync(join(here, f)).toString('base64');
const out = await esbuild.build({ entryPoints: [join(here, 'main.js')], bundle: true, format: 'iife', minify: !dev, write: false, target: 'es2020', legalComments: 'none', alias: { three: join(nm, 'three/build/three.module.js') }, logLevel: 'warning', charset: 'utf8' });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const css = (await esbuild.transform(r('style.css'), { loader: 'css', minify: !dev })).code;
// *-tr.woff: aynı yazı tiplerinin latin-ext bölümünden yalnız ğ ş Ğ Ş İ
const fonts = [['SRAnton', 'anton.woff2', 400], ['SRBarlow', 'barlow-600.woff2', '100 900'], ['SRAnton', 'anton-tr.woff', 400, 1], ['SRBarlow', 'barlow-600-tr.woff', '100 900', 1]].map(([n, f, w, tr]) => { const k = f.split('.').pop(); return `@font-face{font-family:${n};font-weight:${w};font-style:normal;font-display:block;src:url(data:font/${k};base64,${b64(f)}) format('${k}')${tr ? ';unicode-range:U+11E-11F,U+130,U+15E-15F' : ''}}`; }).join('\n');
const lic = `Sky Raiders: Metal Storm HD\nAll models, textures, sounds and code in this file were made for this game.\n\n=== three.js (MIT) ===\n${r('LICENSE-three.txt')}\n=== Anton font (SIL OFL 1.1) ===\n${r('OFL-anton.txt')}\n=== Barlow Condensed font (SIL OFL 1.1) ===\n${r('OFL-barlow.txt')}`.replace(/--+/g, m => '='.repeat(m.length));
const html = `<!doctype html>
<html lang="en" translate="no"><head><meta charset="utf-8"><meta name="google" content="notranslate"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><title>Sky Raiders — Metal Storm HD</title><meta name="description" content="A hand-inked dieselpunk arcade dogfight over Brass Bay."><meta property="og:type" content="website"><meta property="og:title" content="Sky Raiders — Metal Storm HD"><meta property="og:description" content="A hand-inked dieselpunk arcade dogfight over Brass Bay."><meta property="og:url" content="https://furkiozknn.github.io/sky-raiders/"><meta property="og:image" content="https://furkiozknn.github.io/sky-raiders/yayin/gamejolt-kapak.jpg"><meta property="og:image:width" content="1920"><meta property="og:image:height" content="1080"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#201A25"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='5' fill='%23EF3618'/%3E%3Cpath d='M16 4l3 9 10 4-10 3-3 8-3-8-10-3 10-4z' fill='%23FFF1D1' stroke='%23201A25' stroke-width='2'/%3E%3C/svg%3E">
<!--
${lic}
-->
<style>${fonts}
${css}
#boot{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#201A25;color:#FFBF20;font:400 28px SRAnton,Impact,sans-serif;z-index:9;text-align:center;padding:20px}</style></head>
<body><canvas id="gl"></canvas><div id="boot">WARMING THE ENGINES</div><noscript>Sky Raiders needs JavaScript.</noscript><script>try{if(JSON.parse(localStorage.getItem('skyraiders.metalstorm.v1')).set.lang==='tr'){document.documentElement.lang='tr';document.getElementById('boot').textContent='MOTORLAR ISINIYOR'}}catch(e){}</script><script>${js}</script></body></html>
`;
writeFileSync(join(here, '..', 'index.html'), html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB', /https?:\/\/(?!www\.w3\.org|scripts\.sil\.org|openfontlicense|github\.com)[^"'\s)]+/.exec(html.replace(/<!--[\s\S]*?-->/, ''))?.[0] || 'dış adres yok');
