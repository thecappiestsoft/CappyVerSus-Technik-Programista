/* Zapis pytań tekstem: używa go tools/build.js (content/*.txt) i import w aplikacji. Opis formatu: README.md.
   parse(tekst) → { list, errors:[{line, msg}] }. Pytanie: {id,s,d,t,q,c?,g?,f?,a?,ok?,w?,why?,k?,p?,o?,link?} */
(() => {
  const KV = globalThis.KV = globalThis.KV || {}, T = KV.qtext = {};
  const KIND = { '': 'single', P: 'tf', F: 'tf', L: 'gap', D: 'pairs', K: 'order', W: 'line' };
  T.hash = s => { let h = 0x811c9dc5; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36).padStart(7, '0').slice(-6); };
  const pair = s => { const p = s.split('¦').map(x => x.trim()); return p.length > 1 && p[1] !== p[0] ? [p[0], p[1]] : p[0]; };
  T.id = q => (q.s || 'x') + '+' + T.hash([q.t, [].concat(q.q)[0], q.c || '', JSON.stringify(q.a ? [].concat(q.a[0])[0] : q.k == null ? q.p || q.o : q.k)].join('\n'));
  const check = q => {
    const n = (q.a || []).length;
    if (q.t === 'single' && n < 2) return 'potrzebna jedna odpowiedź + i co najmniej jedna -|one + answer and at least one - needed';
    if (q.t === 'multi' && n - q.ok < 1) return 'potrzebna co najmniej jedna odpowiedź -|at least one - answer needed';
    if (n > 6) return 'najwyżej 6 odpowiedzi|at most 6 answers';
    if (q.a && new Set(q.a.map(x => [].concat(x)[0])).size !== n) return 'dwie takie same odpowiedzi|two identical answers';
    if (q.t === 'gap' && !(q.k && q.k.length)) return 'brak odpowiedzi +|no + answer'; if (q.t === 'gap' && !/___/.test([].concat(q.q)[0] + (q.c || ''))) return 'luka to trzy znaki ___|the gap is three characters ___';
    if (q.t === 'pairs' && ((q.p || []).length < 2 || q.p.length > 6)) return 'potrzeba od 2 do 6 par|2 to 6 pairs needed'; if (q.t === 'pairs' && new Set(q.p.map(x => [].concat(x[1])[0])).size !== q.p.length) return 'prawe strony par muszą być różne|right sides must differ';
    if (q.t === 'order' && ((q.o || []).length < 3 || q.o.length > 7)) return 'potrzeba od 3 do 7 kroków|3 to 7 steps needed';
    if (q.t === 'line' && !(q.c && q.k >= 1 && q.k <= q.c.split('\n').length)) return 'podaj kod i numer wiersza po +|give the code and a line number after +'; return '';
  };
  T.check = check;
  T.parse = (text, { sec = '', known } = {}) => {
    const lines = String(text).split(/\r?\n/), list = [], errors = []; let q = null, link = '', at = 0;
    const err = (line, msg) => errors.push({ line, msg });
    const end = () => { if (!q) return; const x = q; q = null; const bad = !x.s ? 'brak działu (= dział)|no section (= section)' : known && !known[x.s] ? `nie ma działu „${x.s}”|no such section: ${x.s}` : check(x); if (bad) return err(at, bad); x.id = T.id(x); x.line = at; list.push(x); };
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i], n = i + 1, m = l.match(/^\?([A-Z]?)\s+(?:\[([123])\]\s*)?(.+)$/);
      if (!l.trim() || l.startsWith('# ')) continue;
      if (l.startsWith('= ')) { end(); sec = l.slice(2).trim(); } else if (l.startsWith('@ ')) { end(); link = l.slice(2).trim(); }
      else if (m) { end(); at = n; if (!(m[1] in KIND)) { err(n, `nieznany rodzaj ?${m[1]}|unknown kind ?${m[1]}`); continue; } q = { s: sec, t: KIND[m[1]], q: pair(m[3]) }; if (m[2]) q.d = +m[2]; if (link) q.link = link; if (q.t === 'tf') q.k = m[1] === 'P' ? 1 : 0; }
      else if (!q) err(n, 'najpierw pytanie: wiersz ze znakiem ?|a question line starting with ? must come first');
      else if (/^~\w*$/.test(l)) { if (l.length > 1) q.g = l.slice(1); const b = []; for (i++; i < lines.length && lines[i] !== '~'; i++) b.push(lines[i]); q.c = b.join('\n'); }
      else if (/^[+-] /.test(l)) {
        const [a, w] = l.slice(2).split('§').map(x => x.trim());
        if (q.t === 'gap') q.k = a.split('|').map(x => x.trim()).filter(Boolean); else if (q.t === 'line') { q.k = +a; if (w) q.why = pair(w); }
        else if (q.t === 'single' || q.t === 'multi') { q.a = q.a || []; q.w = q.w || []; if (l[0] === '+') { if (q.a.length !== (q.ok || 0)) { err(n, 'odpowiedzi + muszą stać przed -|+ answers must come before -'); continue; } q.ok = (q.ok || 0) + 1; if (q.ok > 1) q.t = 'multi'; } else if (!q.ok) { err(n, 'najpierw odpowiedź +|a + answer must come first'); continue; } q.a.push(pair(a)); q.w.push(w ? pair(w) : ''); }
        else err(n, 'ten rodzaj pytania nie ma odpowiedzi + i -|this kind has no + and - answers');
      } else if (l.startsWith('+= ')) { q.k = l.slice(3).split('|').map(x => x.trim()); q.cs = 1; }
      else if (l.startsWith(': ') && l.includes('=>')) { const [a, b] = l.slice(2).split('=>'); (q.p = q.p || []).push([pair(a), pair(b)]); }
      else if (/^\d+\. /.test(l)) (q.o = q.o || []).push(pair(l.replace(/^\d+\. /, '')));
      else if (l.startsWith('> ')) q.why = pair(l.slice(2)); else if (l.startsWith('^ ')) q.f = l.slice(2).trim(); else if (l.startsWith('%')) (q.checks = q.checks || []).push(l.slice(1).trim());
      else err(n, 'nie rozumiem tego wiersza|this line is not understood');
    }
    end(); return { list, errors };
  };
})();
