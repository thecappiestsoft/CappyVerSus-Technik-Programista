/* QuestionService: jedna lista pytań z trzech źródeł (bank CappyQuizExam, pytania CappyVerSus, własne), dobór, przygotowanie, ocena odpowiedzi.
   Nie dotyka strony ani sieci. Losowość bierze z M.seed, więc ten sam mecz da się odtworzyć. */
(() => {
  const KV = globalThis.KV = globalThis.KV || {}, KQ = globalThis.KQ = globalThis.KQ || {}, Q = KV.qs = { own: [] };
  const t0 = x => String([].concat(x)[0] == null ? '' : [].concat(x)[0]), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  Q.TYPES = { single: 'Jedna odpowiedź|One answer', tf: 'Prawda / fałsz|True / false', multi: 'Kilka odpowiedzi|Several answers', gap: 'Luka|Fill the gap', pairs: 'Pary|Pairs', order: 'Kolejność|Ordering', line: 'Wiersz kodu|Line of code' };
  Q.WEIGHT = { single: 10, tf: 3, multi: 2, gap: 2, pairs: 1.6, order: 1.4, line: 1.6 };
  /* losowanie: M.seed to jedyny stan */
  Q.rnd = M => { let a = M.seed = (M.seed + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Q.int = (M, a, b) => a + Math.floor(Q.rnd(M) * (b - a + 1)); Q.shuffle = (M, l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Q.int(M, 0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const weighted = (M, l, w) => { let s = l.reduce((a, x) => a + w(x), 0), r = Q.rnd(M) * s; for (const x of l) { r -= w(x); if (r < 0) return x; } return l[l.length - 1]; };

  const EX = (KV.G && KV.G.exams) || [], inEx = (s, x) => !x || x === 'MIXED' || Q.exams(s).includes(x);
  Q.exams = s => EX.filter(e => e.mix[s]).map(e => e.id); Q.sections = exam => Object.keys(KQ.SECTIONS || {}).filter(s => inEx(s, exam)); Q.mix = id => (EX.find(e => e.id === id) || { mix: Object.fromEntries(Object.keys(KQ.SECTIONS || {}).map(s => [s, 1])) }).mix;
  /* szacowany czas w sekundach: czytanie treści, kodu i odpowiedzi plus namysł zależny od rodzaju i trudności */
  Q.est = (t, d, text, code, opts) => clamp(Math.round((({ single: 4, tf: 3, multi: 8, gap: 9, pairs: 12, order: 11, line: 7 })[t] + text / 17 + code / 13 + opts / 26) * (0.85 + 0.15 * d) / 5) * 5, 10, 75);
  const len = l => (l || []).reduce((a, x) => a + t0(x).length, 0);
  let cache = null, byId = null;
  const entry = (r, src, t = r.t || 'single') => ({ id: r.id, base: r.id, s: r.s, d: r.d, t, src, raw: r, est: Q.est(t, r.d, t0(r.q).length, (r.c || '').length, t === 'pairs' ? len(r.p.flat()) : t === 'order' ? len(r.o) : len(r.a)) });
  Q.all = () => {
    if (cache) return cache; const D = KV.DIFF || {}, l = [];
    for (const q of KQ.BANK || []) { const e = entry({ ...q, d: D[q.id] || 2 }, 'bank'); l.push(e, { ...e, id: 'tf:' + q.id, t: 'tf', est: Q.est('tf', e.d, t0(q.q).length, (q.c || '').length, len(q.a) / 4) }); }
    for (const g of KQ.GEN || []) l.push({ id: 'g:' + g.id, base: 'g:' + g.id, s: g.s, d: D['g:' + g.id] || 2, t: 'single', src: 'gen', raw: g, est: 30 });
    for (const q of KV.EXTRA || []) l.push(entry(q, 'kv')); for (const q of Q.own) l.push(entry({ ...q, d: q.d || 2 }, 'own'));
    byId = new Map(l.map(e => [e.id, e])); return cache = l;
  };
  Q.reset = () => { cache = null; }; Q.setOwn = l => { Q.own = l; cache = null; }; Q.get = id => (Q.all(), byId.get(id));
  Q.fits = (e, f) => inEx(e.s, f.exam) && (!f.cats || !f.cats.length || f.cats.includes(e.s)) && (!f.diff || !f.diff.length || f.diff.includes(e.d)) && (!f.types || !f.types.length || f.types.includes(e.t)) && (!f.only || f.only.includes(e.base)) && (!f.src || f.src === 'all' || (f.src === 'own' ? e.src === 'own' : e.src !== 'own')) && (!f.max || e.est <= f.max);
  Q.pool = f => Q.all().filter(e => Q.fits(e, f));
  /* ile różnych pytań (odmiana prawda/fałsz tego samego pytania się nie liczy) */
  Q.count = f => new Set(Q.pool(f).map(e => e.base)).size;

  /* Dobór: dział według wag egzaminu, potem rodzaj, potem trudność. Gdy brakuje pytań, najpierw odpuszcza trudność, potem rodzaj, na końcu powtórki. */
  Q.pick = (M, sp = {}) => {
    const c = M.cfg, used = new Set(M.used), f = { exam: c.exam, cats: sp.sec ? [].concat(sp.sec) : c.cats, diff: sp.d ? [sp.d] : c.diff, types: sp.types || c.types, only: c.only, src: c.src, max: sp.max };
    const fresh = l => { const n = l.filter(e => !used.has(e.base)); return n.length || !c.repeat ? n : l; };
    let l = fresh(Q.pool(f)); for (const g of [{ ...f, diff: sp.d && c.diff && c.diff.length ? c.diff : [] }, { ...f, diff: [] }, { ...f, diff: [], types: sp.strict ? f.types : [], max: 0 }]) if (!l.length) l = fresh(Q.pool(g));
    if (!l.length) { l = Q.pool({ ...f, diff: [], types: sp.strict ? f.types : [], max: 0 }); if (!l.length) return null; const last = new Set(M.used.slice(-Math.min(10, Math.floor(l.length / 2)))); l = l.filter(e => !last.has(e.base)).length ? l.filter(e => !last.has(e.base)) : l; }
    /* combo: egzaminy na zmianę */
    const at = M.n + (M.id0 || 0), ex = c.exam && c.exam !== 'MIXED' ? c.exam : (EX.map((_, i) => EX[(at + i) % EX.length]).find(x => l.some(e => x.mix[e.s])) || {}).id; const le = l.filter(e => Q.exams(e.s).includes(ex)); if (le.length) l = le;
    const mix = Q.mix(ex), sec = weighted(M, [...new Set(l.map(e => e.s))], s => mix[s] || 1); l = l.filter(e => e.s === sec); const ty = weighted(M, [...new Set(l.map(e => e.t))], t => Q.WEIGHT[t]); l = l.filter(e => e.t === ty);
    return l[Q.int(M, 0, l.length - 1)];
  };

  const LAB = [['Prawda', 'True'], ['Fałsz', 'False']];
  Q.link = r => { const L = r && r.src === 'kv' ? KV.XLINKS : KQ.LINKS, i = r && r.raw.l; return typeof i === 'string' ? (KQ.LINKS || [])[(KQ.GLINK || {})[i]] || null : L && L[i] || null; };
  /* Gotowe pytanie: kolejność wylosowana, klucz w osobnych polach (key, w, why, right, l), których pub() nie oddaje. */
  Q.prepare = (M, e) => {
    let r = e.raw; const o = { id: e.id, base: e.base, src: e.src, t: e.t, s: e.s, d: e.d, est: e.est, l: Q.link(e) };
    if (e.src === 'gen') { for (let k = 0; k < 300; k++) { const g = e.raw.f((a, b) => Q.int(M, a, b)), a = g.a.map(x => typeof x === 'number' ? String(x) : x); if (new Set(a.map(t0)).size === a.length) { r = { q: g.q, a, w: g.w, c: g.c, g: g.g }; break; } } o.est = Q.est('single', e.d, t0(r.q).length, (r.c || '').length, len(r.a)); }
    Object.assign(o, { q: r.q }); if (r.c) o.c = r.c; if (r.g) o.g = r.g; if (r.f && e.src !== 'gen') o.f = r.f;
    if (e.t === 'tf' && r.a) { const k = Q.rnd(M) < .5 ? 0 : Q.int(M, 1, r.a.length - 1); o.claim = r.a[k]; o.opts = LAB; o.key = k ? 1 : 0; o.why = r.w[k]; if (k) { o.right = r.a[0]; o.why2 = r.w[0]; } }
    else if (e.t === 'tf') { o.opts = LAB; o.key = r.k ? 0 : 1; o.why = r.why; }
    else if (e.t === 'single' || e.t === 'multi') { const n = r.ok || 1, p = Q.shuffle(M, r.a.map((_, i) => i)); o.opts = p.map(i => r.a[i]); o.w = p.map(i => (r.w || [])[i] || ''); o.key = e.t === 'single' ? p.indexOf(0) : p.map((x, i) => x < n ? i : -1).filter(i => i >= 0); if (r.why) o.why = r.why; }
    else if (e.t === 'gap') { o.key = r.k; if (r.cs) o.cs = 1; o.why = r.why; o.num = r.k.every(x => /^-?\d+$/.test(x)) ? 1 : 0; }
    else if (e.t === 'pairs') { const p = Q.shuffle(M, r.p.map((_, i) => i)), lf = Q.shuffle(M, r.p.map((_, i) => i)); o.left = lf.map(i => r.p[i][0]); o.opts = p.map(i => r.p[i][1]); o.key = lf.map(i => p.indexOf(i)); o.why = r.why; }
    else if (e.t === 'order') { let p; const id = r.o.map((_, i) => i); do p = Q.shuffle(M, id); while (p.every((x, i) => x === i)); o.opts = p.map(i => r.o[i]); o.key = id.map(i => p.indexOf(i)); o.why = r.why; }
    else if (e.t === 'line') { o.key = r.k - 1; o.why = r.why; }
    return o;
  };
  const PUB = ['t', 's', 'd', 'q', 'c', 'g', 'f', 'opts', 'left', 'claim', 'num'], REV = ['key', 'w', 'why', 'right', 'why2', 'l'];
  const take = (q, k) => { const o = {}; for (const x of k) if (q[x] !== undefined && q[x] !== null) o[x] = q[x]; return o; };
  Q.pub = q => take(q, PUB); Q.rev = q => ({ ...take(q, REV), id: q.base });

  /* odpowiedź z zewnątrz → poprawna postać albo null */
  Q.valid = (q, a) => {
    const n = (q.opts || []).length, idx = x => Number.isInteger(x) && x >= 0 && x < n;
    if (q.t === 'single' || q.t === 'tf') return idx(a) ? a : null; if (q.t === 'line') return Number.isInteger(a) && a >= 0 && a < q.c.split('\n').length ? a : null;
    if (q.t === 'gap') { if (typeof a !== 'string') return null; const s = a.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 60); return s || null; }
    if (!Array.isArray(a) || a.length > 12) return null; if (q.t === 'multi') return a.length && a.every(idx) && new Set(a).size === a.length ? a.slice().sort((x, y) => x - y) : null;
    if (a.length !== n || !a.every(idx) || new Set(a).size !== n) return null; return a.slice();
  };
  const text = (s, cs) => { s = String(s).normalize('NFC').replace(/[„”“]/g, '"').replace(/[‘’]/g, "'").replace(/`/g, '').replace(/\s+/g, ' ').trim().replace(/;$/, '').trim(); return cs ? s : s.toLowerCase(); };
  /* part: ułamek poprawności (za część odpowiedzi jest połowa punktów razy ten ułamek) */
  Q.grade = (q, a) => {
    if (a == null) return { ok: false, part: 0 }; let part = 0;
    if (q.t === 'gap') part = q.key.some(k => text(k, q.cs) === text(a, q.cs)) ? 1 : 0;
    else if (q.t === 'multi') { const hit = a.filter(x => q.key.includes(x)).length, miss = a.length - hit; part = Math.max(0, (hit - miss) / q.key.length); }
    else if (q.t === 'pairs' || q.t === 'order') { part = q.key.filter((k, i) => a[i] === k).length / q.key.length; }
    else part = a === q.key ? 1 : 0;
    return { ok: part === 1, part };
  };
  /* bezpieczna podpowiedź: nie mówi wprost, która odpowiedź jest poprawna */
  Q.hint = (M, q) => {
    if (q.t === 'single') { const l = q.w.map((w, i) => [w, i]).filter(([w, i]) => w && i !== q.key); if (!l.length) return null; return ['why', l[Q.int(M, 0, l.length - 1)][0]]; }
    if (q.t === 'multi') return ['count', q.key.length]; if (q.t === 'gap') return ['letter', q.key[0][0], q.key[0].length]; if (q.t === 'order') return ['first', q.opts[q.key[0]]];
    if (q.t === 'pairs') { const i = Q.int(M, 0, q.key.length - 1); return ['pair', q.left[i], q.opts[q.key[i]]]; } if (q.t === 'line') return ['half', q.key < q.c.split('\n').length / 2 ? 0 : 1]; return null;
  };
})();
