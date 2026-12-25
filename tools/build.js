#!/usr/bin/env node
/* content/*.txt + content/trudnosc.txt + content/courses.json → js/extra.js (pytania, trudność i odnośniki) oraz tytuły stron z js/gra.js. Użycie: node tools/build.js */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), ROOT = path.join(__dirname, '..'), C = path.join(ROOT, 'content');
const demo = process.argv.includes('--przyklad'), txt = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
for (const f of ['quiz/bank.js', 'quiz/gen.js', 'quiz/sections.js', 'gra.js', 'qtext.js']) if (fs.existsSync(path.join(ROOT, 'js', f))) require(path.join(ROOT, 'js', f));
const KQ = globalThis.KQ, KV = globalThis.KV, G = KV.G, courses = JSON.parse(txt(path.join(C, 'courses.json')) || '{}'); KQ.BANK = KQ.BANK || []; KQ.GEN = KQ.GEN || []; let bad = 0; const fail = m => { bad++; console.log('BŁĄD ' + m); };
/* trudność: ręczna ocena, a dla nowych pytań z banku ocena z budowy pytania */
const D = {}; for (const l of txt(path.join(C, 'trudnosc.txt')).split(/\r?\n/)) { if (!l || l[0] === '#') continue; const [s, r] = l.split(': '); for (const x of r.split(' ')) { const [k, v] = x.split('='); D[s === 'gen' ? 'g:' + k : s + '-' + k] = +v; } }
const guess = q => { const n = [].concat(q.q)[0].length; return Math.min(3, 1 + (q.c ? 1 : 0) + (n > 130 ? 1 : 0)); }, fresh = [];
for (const q of KQ.BANK) if (!D[q.id]) { D[q.id] = guess(q); fresh.push(q.id + '=' + D[q.id]); } for (const g of KQ.GEN) if (!D['g:' + g.id]) { D['g:' + g.id] = 2; fresh.push('g:' + g.id); }
const known = new Set([...KQ.BANK.map(q => q.id), ...KQ.GEN.map(g => 'g:' + g.id)]), gone = Object.keys(D).filter(k => !known.has(k)); gone.forEach(k => delete D[k]);
if (fresh.length) console.log('Nowe w banku, trudność oszacowana (dopisz do content/trudnosc.txt):', fresh.join(' ')); if (gone.length) console.log('Wpisy trudności bez pytania:', gone.join(' '));
const L = [], li = new Map(), out = [], ids = new Set();
const link = (k, w) => { if (li.has(k)) return li.get(k); let v; if (/^https:/.test(k)) { v = k.split('|'); if (v.length !== 3) fail(`${w} odnośnik potrzebuje adresu i dwóch tytułów`); } else { const [c, l] = k.split('/'), t = courses[c] && courses[c][l]; if (!t) return fail(`${w} nie ma lekcji ${k}`); const n = 'CappyPasta ' + c.replace('-', ' '); v = [`https://app.cappysoft.pl/CappyPasta-${c}/`, `${n}: ${t[0]}`, `${n}: ${t[1]}`]; } li.set(k, L.push(v) - 1); return L.length - 1; };
const files = demo ? ['przyklad.txt'] : fs.readdirSync(C).filter(f => /^\d.*\.txt$/.test(f)).sort();
for (const f of files) {
  const r = KV.qtext.parse(fs.readFileSync(path.join(C, f), 'utf8'), { known: KQ.SECTIONS }); for (const e of r.errors) fail(`${f}:${e.line} ${e.msg.split('|')[0]}`);
  for (const q of r.list) { const w = `${f}:${q.line}`; if (ids.has(q.id)) fail(w + ' powtórzone pytanie'); ids.add(q.id); if (!q.d) fail(w + ' brak trudności [1-3]'); if (!G.plOnly && !Array.isArray(q.q) && !/Co wypisze/.test(q.q)) fail(w + ' brak wersji angielskiej'); if (q.link) q.l = link(q.link, w); delete q.link; delete q.line; delete q.checks; out.push(q); }
}
if (bad) process.exit(1);
const body = 'KV.EXTRA = [\n' + out.map(q => JSON.stringify(q)).join(',\n') + '\n];\nKV.XLINKS = ' + JSON.stringify(L) + ';\nKV.DIFF = ' + JSON.stringify(D) + ';\n';
const ver = crypto.createHash('sha256').update(body + txt(path.join(ROOT, 'js/quiz/bank.js'))).digest('hex').slice(0, 8);
fs.writeFileSync(path.join(ROOT, 'js/extra.js'), '/* Wygenerowane przez tools/build.js z content/*.txt – nie edytuj ręcznie. */\nglobalThis.KV = globalThis.KV || {};\n' + body + `KV.BANKVER = '${ver}';\n`);
const n = {}; out.forEach(q => n[q.t] = (n[q.t] || 0) + 1); console.log(`${out.length} pytań autorskich, bank ${KQ.BANK.length} + ${KQ.GEN.length} szablonów, wersja ${ver}`, JSON.stringify(n));
/* nazwa i opis z js/gra.js trafiają do obu stron */
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
for (const [f, t, d] of [['index.html', `${G.name} – ${G.title}`, `${G.about} © 2026 CappySoft.pl`], ['gracz/index.html', `${G.name} – dołącz do gry`, `Dołącz telefonem do gry na żywo w ${G.name}. © 2026 CappySoft.pl`]]) { const p = path.join(ROOT, f), a = fs.readFileSync(p, 'utf8'), b = a.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(t)}</title>`).replace(/(<meta name="description" content=")[^"]*/, (_, x) => x + esc(d)).replace(/<noscript>[^<]*</, () => `<noscript>${esc(G.name)} potrzebuje JavaScriptu. / ${esc(G.name)} needs JavaScript.<`); if (a !== b) fs.writeFileSync(p, b); }
