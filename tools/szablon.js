#!/usr/bin/env node
/* Pusta gra VerSus z tego samego silnika (bez pytań).
   node tools/szablon.js ../NowaGra            tworzy nowy folder (istniejącego nie rusza)
   node tools/szablon.js ../NowaGra --silnik   przenosi poprawki silnika do gotowej gry; ustawienia, pytania, rysunki, ikona i README zostają */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.join(__dirname, '..'), arg = process.argv.slice(2).find(a => a[0] !== '-'), upd = process.argv.includes('--silnik'); if (!arg) { console.log('Podaj folder, np. node tools/szablon.js ../NowaGra'); process.exit(1); }
const OUT = path.resolve(ROOT, arg), from = f => path.join(ROOT, f), to = f => path.join(OUT, f), copy = (a, b = a) => { fs.mkdirSync(path.dirname(to(b)), { recursive: true }); fs.copyFileSync(from(a), to(b)); };
if (path.relative(ROOT, OUT).split(path.sep)[0] !== '..') { console.log('Folder gry musi leżeć poza folderem tego projektu.'); process.exit(1); } if (!upd && fs.existsSync(OUT) && fs.readdirSync(OUT).length) { console.log('Folder istnieje i nie jest pusty. Do aktualizacji silnika służy --silnik.'); process.exit(1); } if (upd && !fs.existsSync(to('js/gra.js'))) { console.log('To nie jest folder gry VerSus (brak js/gra.js).'); process.exit(1); }
const own = ['gra.js', 'figures.js', 'extra.js']; for (const f of fs.readdirSync(from('js')).filter(f => f.endsWith('.js') && !own.includes(f))) copy('js/' + f);
for (const f of ['css/app.css', 'LICENSE', '.gitignore', 'tools/build.js', 'tools/bundle.js']) copy(f); copy('szablon/tools/test.js', 'tools/test.js');
for (const f of ['index.html', 'gracz/index.html']) { fs.mkdirSync(path.dirname(to(f)), { recursive: true }); fs.writeFileSync(to(f), fs.readFileSync(from(f), 'utf8').replace(/ *<script src="[^"]*js\/quiz\/[^"]+"><\/script>\n/g, '')); }
if (!upd) { copy('icon.svg'); for (const f of ['README.md', 'js/gra.js', 'js/figures.js', 'content/1-pytania.txt', 'content/przyklad.txt']) copy('szablon/' + f, f); }
for (const t of ['build.js', 'test.js', 'bundle.js']) execFileSync(process.execPath, [to('tools/' + t)], { stdio: 'inherit' }); console.log((upd ? 'Silnik zaktualizowany: ' : 'Gotowa pusta gra: ') + OUT);
