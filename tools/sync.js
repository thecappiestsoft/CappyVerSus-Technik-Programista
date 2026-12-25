#!/usr/bin/env node
/* Kopie z sąsiednich folderów: bank pytań (CappyQuizExam) i moduł pokoju (CappyRoom). Tych plików nie zmienia się tutaj.
   node tools/sync.js            pokazuje, co się różni (nic nie zapisuje)
   node tools/sync.js --zapisz   kopiuje; potem: node tools/build.js && node tools/test.js && node tools/bundle.js */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), ROOT = path.join(__dirname, '..'), UP = path.join(ROOT, '..'), save = process.argv.includes('--zapisz');
const FILES = [['CappyQuizExam/js/bank.js', 'js/quiz/bank.js'], ['CappyQuizExam/js/gen.js', 'js/quiz/gen.js'], ['CappyQuizExam/js/sections.js', 'js/quiz/sections.js'], ['CappyQuizExam/content/courses.json', 'content/courses.json'], ['CappyRoom/kapi-room.js', 'js/kapi-room.js']];
const sum = f => fs.existsSync(f) ? crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 12) : 'brak'; let diff = 0;
for (const [a, b] of FILES) {
  const x = path.join(UP, a), y = path.join(ROOT, b), s = sum(x), d = sum(y);
  if (s === 'brak') { console.log(`${a}: nie ma źródła obok, zostaje kopia ${d}`); continue; }
  if (s === d) { console.log(`${b}: aktualne (${s})`); continue; }
  diff++; if (save) { fs.mkdirSync(path.dirname(y), { recursive: true }); fs.copyFileSync(x, y); } console.log(`${b}: ${d} → ${s}${save ? ' (skopiowane)' : ''}`);
}
if (diff && !save) console.log('Są różnice. Skopiuj je: node tools/sync.js --zapisz');
