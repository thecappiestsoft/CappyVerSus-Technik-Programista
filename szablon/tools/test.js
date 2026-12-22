#!/usr/bin/env node
/* Sprawdza ustawienia gry, pytania i wszystkie tryby. Użycie: node tools/test.js (bez pytań tryby idą na przykładach z content/przyklad.txt) */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../js/'), C = path.join(__dirname, '../content/'); for (const f of ['gra', 'extra', 'qtext', 'questions', 'engine', 'modes', 'bots']) require(R + f + '.js');
const KV = globalThis.KV, KQ = globalThis.KQ, { engine: E, qs: Q, modes: MO, bots: B, G } = KV; let n = 0, bad = 0, warn = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  BŁĄD ' + m); } }, hint = m => { warn++; console.log('  uwaga: ' + m); };
/* ustawienia */
ok(/^[a-z0-9-]{3,32}$/.test(G.id), 'id: małe litery, cyfry i myślnik'); ok(/^https:\/\/.+\/$/.test(G.url), 'url: https i ukośnik na końcu'); ok(G.logo.length === 3 && G.logo.join('') === G.name.slice(0, G.logo.join('').length), 'logo: trzy części nazwy'); ok(!/[\\/:*?"<>|]/.test(G.file), 'file: poprawna nazwa pliku');
const S = Object.keys(KQ.SECTIONS); ok(S.length > 0, 'co najmniej jeden dział'); for (const e of G.exams) { ok(e.id !== 'MIXED', 'zakres nie może mieć id MIXED'); for (const s of Object.keys(e.mix)) ok(KQ.SECTIONS[s], `zakres ${e.id}: nieznany dział ${s}`); } if (G.exams.length) for (const s of S) if (!Q.exams(s).length) hint(`dział ${s} nie należy do żadnego zakresu, więc jest tylko w „combo”`);
if (G.id === 'kapiversus-szablon') hint('id w js/gra.js jest jeszcze z szablonu');
/* pytania */
const real = Q.all().length; if (!real) { hint('gra nie ma pytań; tryby sprawdzam na przykładach'); const r = KV.qtext.parse(fs.readFileSync(C + 'przyklad.txt', 'utf8'), { known: null }); ok(r.errors.length === 0, 'przykłady: ' + JSON.stringify(r.errors)); r.list.forEach((q, i) => { q.s = S[i % S.length]; }); KV.EXTRA = r.list; Q.reset(); }
const M0 = { seed: 3, n: 0, used: [], cfg: E.DEF }; for (const e of Q.all()) { const q = Q.prepare(M0, e), k = q.t === 'gap' ? q.key[0] : q.key; ok(Q.valid(q, k) !== null && Q.grade(q, k).ok, e.id + ': klucz jest poprawną odpowiedzią'); ok(!/"(key|w|why|right|why2)":/.test(JSON.stringify(Q.pub(q))), e.id + ': część publiczna bez klucza'); }
if (real) { const ty = {}, se = {}; for (const e of Q.all()) { ty[e.t] = (ty[e.t] || 0) + 1; se[e.s] = (se[e.s] || 0) + 1; } console.log('Pytania:', real, JSON.stringify(ty), JSON.stringify(se)); for (const s of S) if ((se[s] || 0) < 4) hint(`dział ${s}: mniej niż 4 pytania`); if (real < 40) hint('mniej niż 40 pytań: będą się powtarzać'); const nw = Q.all().filter(e => { const q = Q.prepare(M0, e); return !q.why && !(q.w && q.w.some(Boolean)); }); if (nw.length) hint('bez wyjaśnienia: ' + nw.length); }
/* każdy tryb od startu do wyniku, kapiboty odpowiadają same */
let done = 0; for (const m of MO.list) { const k = Math.max(m.min, Math.min(m.max, 5)); try {
  const M = E.create({ mode: m.id, cfg: { n: 5, time: 20, repeat: true }, seed: 7, now: 0, teams: m.teams ? [{ id: '0', name: 'A' }, { id: '1', name: 'B' }] : [], players: Array.from({ length: k }, (_, i) => ({ id: 'p' + i, nick: 'P' + i, bot: 2 })) }); let t = 0; E.start(M, 0);
  for (let i = 0; i < 40000 && !['MATCH_RESULTS', 'ABORTED'].includes(M.ph); i++) { t += 250; if (M.ph === 'QUESTION_ACTIVE') ok(!/"(key|why|right)":/.test(JSON.stringify(E.view(M, t))), m.id + ': klucz w widoku'); B.run(M, t, a => E.act(M, a, t)); if (['ANSWER_REVEAL', 'ROUND_RESULTS'].includes(M.ph)) E.act(M, { type: 'next' }, t); E.tick(M, t); }
  ok(M.ph === 'MATCH_RESULTS', m.id + ' nie dochodzi do końca: ' + M.ph); if (M.ph === 'MATCH_RESULTS') done++; } catch (e) { ok(false, m.id + ': ' + e.message); } }
console.log(`Tryby rozegrane do końca: ${done}/${MO.list.length}. Sprawdzeń: ${n}, błędów: ${bad}, uwag: ${warn}`); process.exit(bad ? 1 : 0);
