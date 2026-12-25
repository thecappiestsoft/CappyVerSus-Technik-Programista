#!/usr/bin/env node
/* Uruchamia kod z pytań autorskich (content/*.txt): JavaScript w Node, Python i SQL (SQLite) w Pythonie. Bank CappyQuizExam ma własny taki test. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process'), ROOT = path.join(__dirname, '..'), C = path.join(ROOT, 'content'); require(path.join(ROOT, 'js/qtext.js'));
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('BŁĄD ' + m); } }, plain = x => [].concat(x)[0].replace(/^`|`$/g, ''), py = [], norm = s => String(s).trim().split(/\s+/).join(' ');
const js = c => new Promise(r => { const o = []; vm.runInNewContext(c, { console: { log: (...a) => o.push(a.join(' ')) }, setTimeout, Promise }); setTimeout(() => r(o.join(' ')), 30); });
(async () => {
  for (const f of fs.readdirSync(C).filter(f => /^\d.*\.txt$/.test(f))) for (const q of globalThis.KV.qtext.parse(fs.readFileSync(path.join(C, f), 'utf8')).list) for (const k of q.checks || []) {
    const w = `${f}:${q.line}`, code = (q.c || '').replace('___', q.t === 'gap' && !/\/\/ ___|# ___/.test(q.c) ? q.k[0] : ''), want = (k.split('=> ')[1] || '').trim();
    if (q.t === 'gap' && /___/.test([].concat(q.q)[0]) === false && /(\/\/|#) ___/.test(q.c)) ok(q.k[0] === want, w + ' klucz inny niż wynik kodu');
    if (k === 'eval') { if (q.p) q.p.forEach(([a, b]) => ok(JSON.stringify(vm.runInNewContext(plain(a))) === plain(b), `${w} ${plain(a)}`)); else q.a.forEach((a, i) => ok(vm.runInNewContext(plain(a)) === (i < q.ok), `${w} ${plain(a)}`)); }
    else if (k.startsWith('js ')) { const g = await js(code); ok(g === want, `${w} JS: „${g}”, miało być „${want}”`); }
    else if (k.startsWith('pyeval ')) q.p.forEach(([a, b]) => py.push({ w, kind: 'py', code: `${k.slice(7)}\nprint(${plain(a)})`, want: plain(b) }));
    else py.push({ w, kind: k.split(' ')[0], code, want });
  }
  const run = ['python', 'python3', 'py'].find(x => spawnSync(x, ['--version']).status === 0); if (!run) { console.log('Brak Pythona: pominięto ' + py.length + ' sprawdzeń'); } else {
    const src = 'import sys,json,io,contextlib,sqlite3\nT=json.load(sys.stdin);R=[]\nfor t in T:\n  if t["kind"]=="py":\n    b=io.StringIO()\n    with contextlib.redirect_stdout(b): exec(t["code"],{"__name__":"x"})\n    R.append(b.getvalue())\n  else:\n    d=sqlite3.connect(":memory:");d.execute("create table ksiazki(cena int,dzial text)");d.executemany("insert into ksiazki values(?,?)",[(10,None),(40,"WWW"),(50,"WWW"),(60,"Bazy"),(70,"Programowanie"),(80,"WWW")])\n    R.append(" ".join(",".join(map(str,r)) for r in d.execute(t["code"])))\nprint(json.dumps(R))';
    const r = spawnSync(run, ['-I', '-c', src], { input: JSON.stringify(py), encoding: 'utf8' }); if (r.status) { console.log(r.stderr); bad++; } else JSON.parse(r.stdout).forEach((g, i) => ok(norm(g) === norm(py[i].want), `${py[i].w} „${norm(g)}”, miało być „${py[i].want}”`));
  }
  console.log(`${n} sprawdzeń kodu, błędów: ${bad}`); process.exit(bad ? 1 : 0);
})();
