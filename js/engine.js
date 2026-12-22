/* GameEngine: automat stanów meczu. Nie zna ekranu, sieci ani zegara (czas zawsze przychodzi w parametrze), więc działa tak samo na jednym urządzeniu, w pokoju i w testach.
   Tryb to konfiguracja plus lista cech (KV.traits); silnik woła ich funkcje w stałych miejscach: init, choice, chosen, spec, deal, actors, reopen, pre, score, after, over, rank.
   M jest zwykłym obiektem JSON: da się go zapisać i wznowić. */
(() => {
  const KV = globalThis.KV = globalThis.KV || {}, Q = KV.qs, E = KV.engine = {}; KV.traits = KV.traits || {};
  const NEXT = {
    CREATED: ['LOBBY'], LOBBY: ['COUNTDOWN', 'ABORTED'], COUNTDOWN: ['CHOICE', 'QUESTION_ACTIVE', 'PAUSED', 'ABORTED'], CHOICE: ['CHOICE', 'QUESTION_ACTIVE', 'PAUSED', 'ABORTED', 'MATCH_RESULTS'],
    QUESTION_ACTIVE: ['ANSWER_REVEAL', 'QUESTION_ACTIVE', 'CHOICE', 'ROUND_RESULTS', 'MATCH_RESULTS', 'PAUSED', 'ABORTED'], ANSWER_REVEAL: ['ROUND_RESULTS', 'QUESTION_ACTIVE', 'CHOICE', 'MATCH_RESULTS', 'PAUSED', 'ABORTED'],
    ROUND_RESULTS: ['QUESTION_ACTIVE', 'CHOICE', 'MATCH_RESULTS', 'PAUSED', 'ABORTED'], MATCH_RESULTS: [], ABORTED: [], PAUSED: [],
  };
  E.NEXT = NEXT; const to = E.to = (M, ph) => { const ok = M.ph === 'PAUSED' ? ph === M.was || ph === 'ABORTED' : (NEXT[M.ph] || []).includes(ph); if (!ok) throw new Error(`niedozwolone przejście ${M.ph} → ${ph}`); M.ph = ph; };
  const ev = (M, now, t, d) => { M.ev.push({ id: ++M.evn, m: M.id, at: now, t, ...d }); if (M.ev.length > 60) M.ev.shift(); };
  const traits = M => M.tr.map(k => KV.traits[k]).filter(Boolean), each = (M, h, ...a) => { for (const t of traits(M)) if (t[h]) t[h](M, ...a); }, first = (M, h, ...a) => { for (const t of traits(M)) if (t[h]) { const v = t[h](M, ...a); if (v !== undefined && v !== null) return v; } };
  const P = E.player = (M, id) => M.players.find(p => p.id === id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), num = (x, d, a, b) => { x = Number(x); return Number.isFinite(x) ? clamp(x, a, b) : d; };
  const alive = E.alive = M => M.players.filter(p => !M.S[p.id].out && !p.gone).map(p => p.id), members = E.members = (M, t) => M.players.filter(p => p.team === t && !p.gone).map(p => p.id);
  E.each = each; E.note = (M, k, d) => M.q.notes.push({ k, ...d }); E.brk = M => { if (M.q) M.q.brk = 1; };

  /* ---- konfiguracja ---- */
  E.DEF = { exam: 'MIXED', cats: [], diff: [], types: [], n: 10, time: 'auto', speed: 50, explain: 'q', repeat: false, tie: 'sudden', ranked: false, jokers: [], mods: [], lives: 3, bo: 3, setLen: 5, every: 2, sprint: 60, cupq: 4, goal: 70, auto: 0, board: 5, src: 'all', fb: 'close', teams: 2 };
  const LIST = { cats: Object.keys((globalThis.KQ || {}).SECTIONS || {}), diff: [1, 2, 3], types: Object.keys(Q ? Q.TYPES : {}), jokers: ['half', 'time', 'hint', 'swap', 'double'], mods: ['double', 'streak', 'comeback', 'mastery'] };
  /* sprawdza i przycina ustawienia; reguły rankingowe i ustawienia narzucone przez tryb wygrywają z wyborem */
  E.config = (mode, raw = {}) => {
    const m = KV.modes.get(mode), D = { ...E.DEF, ...(m.def || {}) }, c = {}, pick = (k, l) => l.includes(raw[k]) ? raw[k] : D[k], ints = (k, a, b) => Math.round(num(raw[k], D[k], a, b)), list = k => [...new Set((Array.isArray(raw[k]) ? raw[k] : D[k]).filter(x => LIST[k].includes(x)))];
    c.exam = pick('exam', ['MIXED', ...((KV.G && KV.G.exams) || []).map(e => e.id)]); for (const k in LIST) c[k] = list(k); c.n = ints('n', 1, 100); c.time = raw.time === 'auto' ? 'auto' : raw.time === undefined ? D.time : Math.round(num(raw.time, 20, 0, 300)); c.speed = pick('speed', [0, 25, 50]);
    c.explain = pick('explain', ['q', 'round', 'match']); c.repeat = raw.repeat === undefined ? D.repeat : !!raw.repeat; c.tie = pick('tie', ['draw', 'sudden', 'extra', 'stats']); c.ranked = !!(raw.ranked === undefined ? D.ranked : raw.ranked) && m.ranked !== false; c.src = pick('src', ['all', 'std', 'own']); c.fb = pick('fb', ['now', 'close']);
    c.lives = ints('lives', 1, 9); c.bo = pick('bo', [3, 5]); c.setLen = ints('setLen', 3, 10); c.every = ints('every', 1, 5); c.sprint = ints('sprint', 20, 300); c.cupq = ints('cupq', 2, 10); c.goal = ints('goal', 30, 100); c.auto = Math.round(num(raw.auto, D.auto, 0, 60)); c.board = ints('board', 0, 20); c.teams = ints('teams', 2, 6);
    if (Array.isArray(raw.only) && raw.only.length) c.only = raw.only.filter(x => typeof x === 'string').slice(0, 2000);
    Object.assign(c, m.lock || {}); if (c.ranked) { c.mods = c.mods.filter(x => x !== 'comeback'); c.jokers = c.jokers.filter(x => x !== 'double'); c.speed = Math.min(c.speed, 25); c.src = 'std'; delete c.only; }
    return c;
  };
  E.types = (m, c) => { const l = m.types || Object.keys(Q.TYPES), r = c.types.length ? l.filter(t => c.types.includes(t)) : l; return r.length ? r : l; };

  E.create = ({ id, mode, cfg, players, teams = [], seed = 1, seat = false, net = false, now = 0 }) => {
    const m = KV.modes.get(mode), M = { v: 1, id: id || 'm' + (seed >>> 0).toString(36), id0: seed & 1, mode: m.id, cfg: E.config(m.id, cfg), ph: 'CREATED', n: 0, seed: seed | 0, players: [], S: {}, teams: [], T: {}, used: [], hist: [], ev: [], evn: 0, x: {}, cdone: [], seat, net, at: now, tb: null, until: 0 };
    M.tr = [...(m.traits || []), ...M.cfg.mods.filter(x => !(m.traits || []).includes(x))]; M.N = M.cfg.n; if (m.teams) for (const t of teams.slice(0, 6)) { M.teams.push({ id: t.id, name: t.name }); M.T[t.id] = { bonus: 0, lives: 0, out: 0 }; }
    for (const p of players) add(M, p); if (M.cfg.ranked || m.hand === false) M.players.forEach(p => p.hand = 0); each(M, 'init'); to(M, 'LOBBY'); return M;
  };
  const add = (M, p) => { M.players.push({ id: p.id, nick: p.nick, look: p.look || {}, team: M.teams.some(t => t.id === p.team) ? p.team : M.teams.length ? M.teams[M.players.length % M.teams.length].id : null, bot: p.bot || 0, hand: [1, 2].includes(p.hand) ? p.hand : 0, on: p.on !== false }); M.S[p.id] = { pts: 0, ok: 0, bad: 0, none: 0, str: 0, best: 0, ms: 0, cats: {}, jok: [], out: 0, lives: M.cfg.lives, hold: 0 }; };
  E.fits = (mode, n) => { const m = KV.modes.get(mode); return n >= m.min && n <= m.max; };
  E.start = (M, now) => { to(M, 'COUNTDOWN'); M.at = now; M.until = now + 3000; ev(M, now, 'MATCH_STARTED'); };

  /* ---- kolejność na wyniku ---- */
  const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (b[i] || 0) - (a[i] || 0); if (Math.abs(d) > 1e-9) return d; } return 0; };
  const place = l => { l.sort((a, b) => cmp(a.k, b.k)); l.forEach((x, i) => { x.place = i && !cmp(l[i - 1].k, x.k) ? l[i - 1].place : i + 1; }); return l; };
  const stat = (M, s) => M.cfg.tie === 'stats' ? [s.ok, -s.ms] : [];
  E.rank = M => place(M.players.map(p => { const s = M.S[p.id], own = first(M, 'rank', p.id) || [s.pts], t = M.tb && M.tb.rank ? [M.tb.rank[M.teams.length ? p.team : p.id] || 0] : []; return { id: p.id, k: [s.out ? s.out - 1e6 : 0, ...own, ...t, ...stat(M, s)] }; }));
  E.teamPts = (M, t) => { const l = M.players.filter(p => p.team === t), sum = l.reduce((a, p) => a + M.S[p.id].pts, 0), sizes = new Set(M.teams.map(x => M.players.filter(p => p.team === x.id).length)); return Math.round((sizes.size > 1 && !KV.modes.get(M.mode).single ? sum / Math.max(1, l.length) : sum) + M.T[t].bonus); };
  E.teamRank = M => place(M.teams.map(t => { const l = M.players.filter(p => p.team === t.id).map(p => M.S[p.id]); return { id: t.id, pts: E.teamPts(M, t.id), k: [M.T[t.id].out ? M.T[t.id].out - 1e6 : 0, E.teamPts(M, t.id), M.tb && M.tb.rank ? M.tb.rank[t.id] || 0 : 0, ...(M.cfg.tie === 'stats' ? [l.reduce((a, s) => a + s.ok, 0) / Math.max(1, l.length)] : [])] }; }));
  E.top = M => { const r = M.teams.length ? E.teamRank(M) : E.rank(M); return r.filter(x => x.place === 1).map(x => x.id); };

  /* ---- pytanie ---- */
  const draw = E.draw = (M, sp) => { const e = Q.pick(M, sp); if (!e) return null; M.used.push(e.base); const o = Q.prepare(M, e); o.lim = Math.round((M.cfg.time === 'auto' ? o.est : M.cfg.time) * 1000 * (sp.time || 1)); return o; };
  const limit = E.limit = (M, p) => { const q = M.q, o = q.list[q.of[p]]; if (q.sprint) return M.cfg.sprint * 1000; if (!o || !o.lim) return 0; return Math.round(o.lim * (P(M, p).hand === 2 ? .7 : 1)) + (q.ext[p] || 0); };
  function open(M, now) {
    const m = KV.modes.get(M.mode), sp = { d: 0, sec: null, types: E.types(m, M.cfg), mult: 1, base: 100, time: 1, tags: [], strict: !!m.types }; each(M, 'spec', sp);
    const q = M.q = { list: [], of: {}, who: [], t0: {}, ans: {}, gain: {}, ext: {}, cut: {}, hint: {}, dbl: {}, notes: [], dead: [], tags: sp.tags, mult: sp.mult, base: sp.base, at: now, tips: {}, prev: {} };
    if (M.tb) { q.who = M.teams.length ? M.players.filter(p => M.tb.left.includes(p.team) && !p.gone).map(p => p.id) : M.tb.left.slice(); q.tb = 1; sp.d = sp.d || 0; } else q.who = first(M, 'actors') || alive(M);
    for (const r of E.rank(M)) q.prev[r.id] = r.place; const dealt = !M.tb && first(M, 'deal', q, sp); if (!dealt) { const o = draw(M, sp); if (o) { q.list.push(o); for (const p of M.players) q.of[p.id] = 0; } }
    if (!q.list.length) { M.dry = 1; return finish(M, now, true); }
    M.n++; M.cdone = []; to(M, 'QUESTION_ACTIVE'); M.until = 0; if (!M.tb) first(M, 'opened', now); for (const p of q.who) if (!(M.seat && !P(M, p).bot) || q.shared) q.t0[p] = now;
    if (M.seat && !q.shared) { const h = q.who.filter(p => !P(M, p).bot); if (h.length === 1 && M.players.filter(p => !p.bot && !p.gone).length === 1) q.t0[h[0]] = now; q.line = h.map((_, i) => h[(i + M.n) % h.length]); }
    ev(M, now, 'QUESTION_STARTED', { n: M.n });
  }
  /* kto teraz trzyma urządzenie (gra na jednym ekranie) */
  E.seatNow = M => { if (!M.seat) return null; if (M.ph === 'CHOICE') return M.ch.who.find(p => !(p in M.ch.got) && !P(M, p).bot) || null; if (M.ph !== 'QUESTION_ACTIVE') return null; if (M.q.turn) return M.q.turn.p; if (M.q.shared) return null; const l = M.q.line || M.q.who; return l.find(p => M.q.who.includes(p) && !M.q.ans[p] && !P(M, p).bot) || null; };
  const ghost = E.ghost = (M, p) => !!(M.S[p] && M.S[p].out && !M.seat && M.ph === 'QUESTION_ACTIVE' && !M.q.shared && !M.q.sprint && !M.tb && M.q.of[p] !== undefined);
  const done = (M, p, now) => M.q.ans[p] || (!P(M, p).on && now - (P(M, p).off || 0) > 5000) || P(M, p).gone;

  function answer(M, a, now) {
    const q = M.q, p = a.p; if (M.ph !== 'QUESTION_ACTIVE') return 'closed'; if (a.seq !== undefined && a.seq !== M.n) return 'old'; if (!P(M, p)) return 'who';
    if (q.tipper && q.tipper.includes(p)) { const o = q.list[q.of[p]], v = Q.valid(o, a.a); if (v === null) return 'bad'; q.tips[p] = v; return ''; }
    if (q.turn) { if (q.turn.p !== p) return 'turn'; } else if (q.shared) return 'buzz';
    const gh = ghost(M, p); if (!gh && !q.who.includes(p)) return 'who'; if (q.ans[p] && !q.sprint) return 'twice'; const t = gh ? q.at : q.turn ? q.turn.t0 : q.t0[p]; if (t === undefined) return 'wait';
    if (q.sprint) return KV.traits.sprint.answer(M, a, now); const o = q.list[q.of[p]], v = Q.valid(o, a.a); if (v === null) return 'bad'; if (q.dead.length && q.dead.includes(v)) return 'bad'; if (q.cut[p] && q.cut[p].includes(v)) return 'bad';
    const lim = q.turn ? q.turn.lim : limit(M, p), ms = Math.max(0, now - t - clamp(a.adj || 0, 0, 300)); if (lim && ms > lim + 400) return 'late';
    const g = Q.grade(o, v), r = { a: v, ms: lim ? Math.min(ms, lim) : ms, ...g }; ev(M, now, 'ANSWER_ACCEPTED', { p });
    if (gh) { q.ans[p] = { ...r, ghost: 1 }; return ''; } if (q.turn) return KV.traits.buzz.answered(M, p, r, now); q.ans[p] = r; settle(M, now); return '';
  }
  function settle(M, now) { const q = M.q; if (M.ph !== 'QUESTION_ACTIVE' || q.shared || q.sprint) return; if (q.who.every(p => done(M, p, now))) close(M, now); }

  const close = E.close = (M, now) => {
    const q = M.q; if (M.ph !== 'QUESTION_ACTIVE') return; if (!M.tb && first(M, 'reopen', now)) return;
    if (!q.opt) for (const p of q.who) if (!q.ans[p]) q.ans[p] = { a: null, ms: limit(M, p) || now - (q.t0[p] || now), ok: false, part: 0, none: 1 };
    const who = q.who.filter(p => q.ans[p] && !q.ans[p].ghost && !P(M, p).gone); q.res = who; if (!M.tb) each(M, 'pre', who); if (!q.sprint) for (const p of who) score(M, p, q.list[q.of[p]], q.ans[p]);
    for (const p in q.ans) if (q.ans[p].ghost) stats(M, p, q.list[q.of[p]], q.ans[p], true);
    if (M.tb) tieStep(M); else each(M, 'after', now);
    M.hist.push({ n: M.n, list: q.list, of: q.of, mult: q.mult, tb: q.tb, ans: Object.fromEntries(Object.entries(q.ans).map(([p, x]) => [p, { a: x.a, ok: x.ok ? 1 : 0, g: q.gain[p] ? q.gain[p].pts : 0, ms: x.ms, all: x.all }])) });
    ev(M, now, 'QUESTION_ENDED', { n: M.n }); ev(M, now, 'SCORE_UPDATED');
    if (M.tr.includes('dark') || q.sprint) { M.quiet = 1; go(M, now); M.quiet = 0; return; } to(M, 'ANSWER_REVEAL'); M.until = M.cfg.auto ? now + M.cfg.auto * 1000 : 0;
  };
  const stats = E.stats = (M, p, o, r, gh) => { const s = M.S[p], c = s.cats[o.s] = s.cats[o.s] || [0, 0]; c[1]++; if (r.ok) c[0]++; if (gh) { s.gok = (s.gok || 0) + (r.ok ? 1 : 0); return; } if (r.ok) { s.ok++; s.str++; s.best = Math.max(s.best, s.str); } else { r.none ? s.none++ : s.bad++; s.str = 0; } s.ms += Math.round(r.ms); };
  /* punkty = (podstawa + szybkość) × mnożnik + dodatki; wynik nigdy nie spada poniżej zera */
  const score = E.score = (M, p, o, r) => {
    const q = M.q, c = { ok: r.ok, part: r.part, ms: r.ms, lim: limit(M, p), base: r.ok ? q.base : Math.round(q.base * .5 * r.part), bonus: 0, mult: q.mult, add: [], o, none: r.none }; stats(M, p, o, r);
    if (r.ok && M.cfg.speed && c.lim) c.bonus = E.speed(M.cfg.speed, c.ms, c.lim); if (M.tb) { q.gain[p] = { pts: 0, parts: [] }; return; }
    each(M, 'score', p, c); if (q.dbl[p]) { if (r.ok) c.mult *= 2; else c.add.push(['joker', -50]); } let v = (c.base + c.bonus) * c.mult; const parts = []; if (c.base) parts.push([r.ok ? 'ok' : 'part', c.base]); if (c.bonus) parts.push(['speed', c.bonus]); if (c.mult !== 1 && v) parts.push(['mult', c.mult]);
    if (P(M, p).hand === 1 && v) { v *= .75; parts.push(['hand', 75]); } for (const x of c.add) if (x[1]) { v += x[1]; parts.push(x); } E.give(M, p, Math.round(v), parts);
  };
  E.speed = (max, left0, lim) => Math.floor(max * Math.max(0, lim - left0) / lim);
  E.give = (M, p, v, parts = []) => { const s = M.S[p], g = M.q.gain[p] = M.q.gain[p] || { pts: 0, parts: [] }, was = s.pts; s.pts = Math.max(0, s.pts + v); g.pts += s.pts - was; g.parts.push(...parts); };
  E.drop = (M, p) => { M.S[p].out = M.n; M.q.notes.push({ k: 'out', p }); M.q.brk = 1; };

  /* ---- dalszy ciąg ---- */
  const over = M => { const v = first(M, 'over'); return v === undefined ? M.n >= M.N : v; };
  function go(M, now) { if (M.dry) return finish(M, now, true); if (M.tb) return M.tb.end ? finish(M, now, true) : open(M, now); if (over(M)) return finish(M, now); step(M, now); }
  function step(M, now) {
    const c = first(M, 'choice'); if (c) { M.ch = { ...c, got: {}, at: now, n: M.n }; M.until = M.seat ? 0 : now + (c.sec || 15) * 1000; to(M, 'CHOICE'); return; } open(M, now);
  }
  function chosen(M, now) { const c = M.ch; for (const p of c.who) if (!(p in c.got)) c.got[p] = c.def === undefined ? null : c.def; M.ch = null; M.cdone.push(c.k); first(M, 'chosen', c); step(M, now); }
  function proceed(M, now) {
    if (M.ph === 'ANSWER_REVEAL') { const end = M.tb ? M.tb.end : over(M), brk = M.q.brk || (M.cfg.board && M.n % M.cfg.board === 0 && !M.tb); if (brk && !end && M.players.length > 1) { to(M, 'ROUND_RESULTS'); M.until = M.cfg.auto ? now + M.cfg.auto * 1000 : 0; ev(M, now, 'ROUND_ENDED'); return ''; } go(M, now); return ''; }
    if (M.ph === 'ROUND_RESULTS') { go(M, now); return ''; } return 'closed';
  }
  /* dogrywka: nagła śmierć albo jedno pytanie; punktów już nie zmienia, tylko kolejność remisujących */
  function finish(M, now, force) {
    const m = KV.modes.get(M.mode); if (!force && !m.coop && !M.tb && m.comp !== false && ['sudden', 'extra'].includes(M.cfg.tie)) { const t = E.top(M); if (t.length > 1) { M.tb = { left: t, k: 0, max: M.cfg.tie === 'extra' ? 1 : 8, rank: {}, end: false }; ev(M, now, 'TIE_BREAK'); return open(M, now); } }
    M.end = now; M.until = 0; to(M, 'MATCH_RESULTS'); M.win = m.coop ? (M.x.won ? M.players.map(p => p.id) : []) : m.comp === false ? [] : M.teams.length ? M.players.filter(p => E.top(M).includes(p.team)).map(p => p.id) : E.top(M); ev(M, now, 'MATCH_ENDED');
  }
  function tieStep(M) {
    const t = M.tb, q = M.q, val = id => { if (!M.teams.length) return q.ans[id] && q.ans[id].ok ? 1 : 0; const l = q.res.filter(p => P(M, p).team === id); return l.length ? l.filter(p => q.ans[p].ok).length / l.length : 0; }, ms = id => { const l = M.teams.length ? q.res.filter(p => P(M, p).team === id && q.ans[p].ok) : [id]; return l.length ? l.reduce((a, p) => a + q.ans[p].ms, 0) / l.length : 1e9; };
    t.k++; const best = Math.max(...t.left.map(val)), stay = t.left.filter(x => val(x) === best); for (const x of t.left) t.rank[x] = stay.includes(x) ? t.k + 1 : t.k; t.left = stay;
    if (stay.length > 1 && t.k >= t.max) { if (best > 0) { const f = Math.min(...stay.map(ms)); t.left = stay.filter(x => ms(x) === f); t.left.forEach(x => t.rank[x] = t.k + 2); } t.end = true; } else if (stay.length === 1) t.end = true; q.notes.push({ k: t.end ? 'tbend' : 'tb', n: t.left.length });
  }

  /* ---- jokery: każdy raz na mecz ---- */
  function joker(M, a, now) {
    const q = M.q, p = a.p, k = a.k, s = M.S[p]; if (M.ph !== 'QUESTION_ACTIVE' || !s) return 'closed'; if (!M.cfg.jokers.includes(k) || s.jok.includes(k)) return 'used'; if (q.shared || q.sprint || M.tb || !q.who.includes(p) || q.ans[p] || q.t0[p] === undefined || q.dead.length) return 'no';
    const o = q.list[q.of[p]], lim = limit(M, p); if (lim && now - q.t0[p] > lim) return 'late';
    if (k === 'half') { if (o.t !== 'single' || o.opts.length < 4) return 'no'; q.cut[p] = Q.shuffle(M, o.opts.map((_, i) => i).filter(i => i !== o.key)).slice(0, 2); }
    else if (k === 'time') { if (!lim) return 'no'; q.ext[p] = (q.ext[p] || 0) + 5000; } else if (k === 'hint') { const h = Q.hint(M, o); if (!h) return 'no'; q.hint[p] = h; }
    else if (k === 'swap') { const n = draw(M, { d: o.d, types: [o.t], time: o.lim && M.cfg.time !== 'auto' ? o.lim / 1000 / M.cfg.time : 1 }); if (!n) return 'no'; q.list.push(n); q.of[p] = q.list.length - 1; q.t0[p] = now; delete q.cut[p]; delete q.hint[p]; }
    else q.dbl[p] = 1; s.jok.push(k); ev(M, now, 'JOKER', { p, k }); return '';
  }
  const shift = (M, d) => { if (M.until) M.until += d; if (M.ch) M.ch.at += d; const q = M.q; if (q) { q.at += d; for (const p in q.t0) q.t0[p] += d; if (q.turn) q.turn.t0 += d; if (q.bz) q.bz.until += d; if (q.sprint) for (const p in q.sp) q.sp[p].lock += d; } };

  /* Jedyne wejście zmieniające mecz. Zwraca '' albo kod odmowy; zła akcja niczego nie zmienia. */
  E.act = (M, a, now) => {
    switch (a.type) {
      case 'answer': { const r = answer(M, a, now); if (r) ev(M, now, 'ANSWER_REJECTED', { p: a.p, why: r }); return r; }
      case 'buzz': return M.ph === 'QUESTION_ACTIVE' && M.q.shared && P(M, a.p) ? KV.traits.buzz.press(M, a, now) : 'closed';
      case 'ready': if (M.ph !== 'QUESTION_ACTIVE' || E.seatNow(M) !== a.p || M.q.t0[a.p] !== undefined) return 'closed'; M.q.t0[a.p] = now; return '';
      case 'choose': { const c = M.ch; if (M.ph !== 'CHOICE' || !c.who.includes(a.p)) return 'closed'; if (a.p in c.got) return 'twice'; const l = c.mine ? c.mine[a.p] || c.opts : c.opts; if (!l.some(o => o.v === a.v)) return 'bad'; c.got[a.p] = a.v; if (c.who.every(p => p in c.got)) chosen(M, now); return ''; }
      case 'joker': return joker(M, a, now);
      case 'next': return proceed(M, now);
      case 'skip': if (M.ph === 'CHOICE') { chosen(M, now); return ''; } if (M.ph !== 'QUESTION_ACTIVE') return 'closed'; if (M.q.sprint) { for (const p of M.q.who) M.q.ans[p] = M.q.ans[p] || { done: 1 }; } if (M.q.turn) { M.q.turn = null; } M.q.over = 1; close(M, now); return '';
      case 'time': { if (M.ph !== 'QUESTION_ACTIVE' || M.q.sprint) return 'closed'; const s = clamp(Math.round(+a.s || 0), 5, 120) * 1000; for (const o of M.q.list) if (o.lim) o.lim += s; return ''; }
      case 'pause': if (!['COUNTDOWN', 'CHOICE', 'QUESTION_ACTIVE', 'ANSWER_REVEAL', 'ROUND_RESULTS'].includes(M.ph)) return 'closed'; M.was = M.ph; M.ph = 'PAUSED'; M.pat = now; M.pwhy = a.why || ''; return '';
      case 'resume': if (M.ph !== 'PAUSED') return 'closed'; to(M, M.was); shift(M, now - M.pat); M.pwhy = ''; return '';
      case 'on': { const p = P(M, a.p); if (!p || p.on === !!a.on) return 'same'; p.on = !!a.on; p.off = p.on ? 0 : now; ev(M, now, p.on ? 'PLAYER_RECONNECTED' : 'PLAYER_LEFT', { p: p.id }); return ''; }
      case 'join': { const m = KV.modes.get(M.mode); if (P(M, a.player.id)) return 'same'; if (m.late === false || M.players.length >= m.max || ['MATCH_RESULTS', 'ABORTED'].includes(M.ph)) return 'no'; add(M, a.player); const p = M.players[M.players.length - 1]; if (M.q && M.ph !== 'QUESTION_ACTIVE') M.q.of[p.id] = 0; first(M, 'joined', p.id); ev(M, now, 'PLAYER_JOINED', { p: p.id }); return ''; }
      case 'leave': { const p = P(M, a.p); if (!p || p.gone) return 'same'; p.gone = 1; p.on = false; if (!M.S[p.id].out) M.S[p.id].out = Math.max(1, M.n); if (M.ph !== 'MATCH_RESULTS' && M.ph !== 'ABORTED' && walkover(M)) { if (M.ph === 'PAUSED') { M.ph = M.was; } M.tb = null; finish(M, now, true); } else settle(M, now); return ''; }
      case 'end': if (['LOBBY', 'MATCH_RESULTS', 'ABORTED'].includes(M.ph)) return 'closed'; if (M.ph === 'PAUSED') M.ph = M.was; if (M.ph === 'QUESTION_ACTIVE' && M.q.sprint) return E.act(M, { type: 'skip' }, now); if (!M.hist.length) { to(M, 'ABORTED'); return ''; } if (M.ph === 'COUNTDOWN') return 'closed'; finish(M, now, true); return '';
      case 'abort': if (['MATCH_RESULTS', 'ABORTED'].includes(M.ph)) return 'closed'; to(M, 'ABORTED'); return '';
      default: return 'type';
    }
  };
  /* gdy zostaje jedna strona, wygrywa bez gry */
  const walkover = M => { const m = KV.modes.get(M.mode); if (m.coop || m.comp === false) return !M.players.some(p => !p.gone); return M.teams.length ? M.teams.filter(t => M.players.some(p => p.team === t.id && !p.gone)).length < 2 : M.players.filter(p => !p.gone).length < 2; };

  /* upływ czasu; wołać co ok. 100 ms */
  E.tick = (M, now) => {
    if (M.ph === 'COUNTDOWN' && now >= M.until) { M.until = 0; step(M, now); return true; }
    if (M.ph === 'CHOICE') { const bots = M.ch.who.every(p => p in M.ch.got || !P(M, p).on || P(M, p).gone); if ((M.until && now >= M.until) || (bots && !M.seat && now - M.ch.at > 3000)) { chosen(M, now); return true; } }
    if (M.ph === 'QUESTION_ACTIVE') {
      const q = M.q, n = M.n; if (q.shared) return KV.traits.buzz.tick(M, now); if (q.sprint) return KV.traits.sprint.tick(M, now); let hit = false; const grace = M.net ? 700 : 0;
      for (const p of q.who) { const l = limit(M, p); if (!q.ans[p] && l && q.t0[p] !== undefined && now > q.t0[p] + l + grace) { q.ans[p] = { a: null, ms: l, ok: false, part: 0, none: 1 }; hit = true; ev(M, now, 'TIMEOUT', { p }); } }
      settle(M, now); return hit || M.ph !== 'QUESTION_ACTIVE' || M.n !== n;
    }
    if ((M.ph === 'ANSWER_REVEAL' || M.ph === 'ROUND_RESULTS') && M.until && now >= M.until) { proceed(M, now); return true; } return false;
  };

  /* ---- co wolno pokazać ---- publiczne S dla wszystkich i osobiste D dla jednej osoby. Klucz odpowiedzi pojawia się tylko po odsłonięciu. */
  const shown = M => ['ANSWER_REVEAL', 'ROUND_RESULTS', 'MATCH_RESULTS'].includes(M.ph) || (M.ph === 'PAUSED' && ['ANSWER_REVEAL', 'ROUND_RESULTS'].includes(M.was));
  const phase = M => M.ph === 'PAUSED' ? M.was : M.ph; const dark = M => M.tr.includes('dark') && M.ph !== 'MATCH_RESULTS';
  const revOf = (M, i, h = M.q) => { const o = h.list[i], n = (o.opts || []).length, cnt = o.t === 'single' || o.t === 'tf' || o.t === 'multi' ? Array(n).fill(0) : null; let all = 0, ok = 0; for (const p in h.ans) if (h.of[p] === i && !h.ans[p].none) { const x = h.ans[p]; all++; if (x.ok) ok++; if (cnt) for (const k of [].concat(x.a)) if (cnt[k] !== undefined) cnt[k]++; } return { ...Q.pub(o), ...Q.rev(o), cnt, all, right_n: ok }; };
  E.view = (M, now) => {
    const m = KV.modes.get(M.mode), ph = phase(M), sh = shown(M), rk = Object.fromEntries(E.rank(M).map(r => [r.id, r.place])), q = M.q, dk = dark(M), V = { id: M.id, mode: M.mode, ph, paused: M.ph === 'PAUSED' ? M.pwhy || 1 : 0, n: M.n, N: M.tr.some(t => (KV.traits[t] || {}).endless) ? 0 : M.N, seq: M.n, now, until: M.until || 0, tb: M.tb ? M.tb.k + (sh ? 0 : 1) : 0, ranked: M.cfg.ranked ? 1 : 0, dark: dk ? 1 : 0, seat: M.seat ? 1 : 0, explain: M.cfg.explain, x: first(M, 'view') || {} };
    for (const t of traits(M)) if (t.show) Object.assign(V.x, t.show(M));
    V.players = M.players.map(p => { const s = M.S[p.id], o = { id: p.id, nick: p.nick, look: p.look, pts: dk ? null : s.pts, place: dk ? 0 : rk[p.id] }; if (p.team) o.team = p.team; if (p.bot) o.bot = 1; if (p.hand) o.hand = p.hand; if (s.out) o.out = 1; if (p.gone) o.gone = 1; if (!p.on) o.off = 1; if (m.traits && m.traits.includes('lives')) o.lives = s.lives; if (q && ph === 'QUESTION_ACTIVE') { if (q.ans[p.id] && !q.sprint) o.done = 1; if (q.who.includes(p.id)) o.in = 1; } if (q && sh && ph !== 'MATCH_RESULTS') { const a = q.ans[p.id]; if (a) o.ok = a.ok ? 1 : a.part > 0 ? .5 : 0; if (a && a.none) o.none = 1; if (q.gain[p.id]) o.g = q.gain[p.id].pts; o.up = (q.prev[p.id] || 0) - rk[p.id]; } return o; });
    if (M.teams.length) { const tr = Object.fromEntries(E.teamRank(M).map(r => [r.id, r])); V.teams = M.teams.map(t => ({ id: t.id, name: t.name, pts: dk ? null : tr[t.id].pts, place: dk ? 0 : tr[t.id].place, out: M.T[t.id].out ? 1 : 0, ...(m.traits.includes('tlives') ? { lives: M.T[t.id].lives } : {}) })); }
    if (M.ph === 'MATCH_RESULTS' || M.ph === 'ABORTED') { V.win = M.win || []; V.coop = m.coop ? (M.x.won ? 'win' : 'lose') : ''; V.dur = (M.end || now) - M.at; V.stats = Object.fromEntries(M.players.map(p => { const s = M.S[p.id], a = s.ok + s.bad + s.none; return [p.id, { ok: s.ok, all: a, best: s.best, avg: a ? Math.round(s.ms / a / 100) / 10 : 0, cats: s.cats }]; })); return V; }
    if (ph === 'CHOICE') V.ch = { k: M.ch.k, who: M.ch.who, opts: M.ch.opts, got: Object.keys(M.ch.got), info: M.ch.info };
    if (q && (ph === 'QUESTION_ACTIVE' || sh)) {
      const same = !q.sprint && new Set(q.who.map(p => q.of[p])).size < 2; V.q = { mult: q.mult, base: q.base, tags: q.tags, who: q.who, dead: q.dead, notes: sh ? q.notes : [], tip: q.tipper ? 1 : 0 }; if (q.sprint) V.q.sprint = M.cfg.sprint; const i0 = q.of[q.who[0]] || 0;
      if (ph === 'QUESTION_ACTIVE') { if (same) { V.q.o = Q.pub(q.list[i0]); if (!M.seat || q.shared) V.q.end = end(M); } else if (!q.sprint) V.q.many = q.list.map((o, i) => ({ s: o.s, d: o.d, n: q.who.filter(p => q.of[p] === i).length })); if (q.shared) { V.q.buzz = 1; V.q.block = q.block; if (q.turn) V.q.turn = { p: q.turn.p, end: q.turn.t0 + q.turn.lim }; if (q.turn) V.q.held = q.held; } if (q.stage) V.q.stage = q.stage; }
      else if (!M.tr.includes('dark')) V.q.rev = [...new Set([...q.who.map(p => q.of[p]), ...(q.who.length ? [] : [0])])].map(i => revOf(M, i)).slice(0, 6);
    }
    if (ph === 'ROUND_RESULTS' && M.cfg.explain === 'round') V.back = M.hist.slice(-(M.cfg.board || 5)).map(h => revOf(M, 0, h)); return V;
  };
  const end = M => { const q = M.q, o = q.list[q.of[q.who[0]] || 0]; if (!o || !o.lim) return 0; if (q.shared) return (q.held ? 0 : q.t0all + o.lim); const l = q.who.map(p => q.t0[p]).filter(x => x !== undefined); return l.length ? Math.min(...l) + o.lim : 0; };
  E.personal = (M, id, now) => {
    const p = P(M, id); if (!p) return { id, seq: M.n, watch: 1 }; const s = M.S[id], q = M.q, ph = phase(M), sh = shown(M), dk = dark(M), rk = E.rank(M).find(r => r.id === id), D = { id, seq: M.n, pts: dk ? null : s.pts, place: dk ? 0 : rk.place, str: dk ? 0 : s.str, out: s.out ? 1 : 0, team: p.team, can: '' };
    if (M.cfg.jokers.length) D.jok = M.cfg.jokers.filter(k => !s.jok.includes(k)); if (KV.modes.get(M.mode).traits.includes('lives')) D.lives = s.lives;
    if (ph === 'CHOICE' && M.ch.who.includes(id)) { D.ch = M.ch.mine ? M.ch.mine[id] : null; D.got = id in M.ch.got ? { v: M.ch.got[id] } : null; D.can = D.got ? '' : 'choose'; }
    if (q && ph === 'QUESTION_ACTIVE') {
      const gh = ghost(M, id), i = q.of[id], o = q.list[i], many = q.sprint || new Set(q.who.map(x => q.of[x])).size > 1, a = q.ans[id];
      if (q.sprint) { const z = q.sp[id]; if (z) { D.sp = { i: z.i, ok: z.ok, n: z.n, last: z.last, lock: z.lock, g: z.g }; if (q.t0[id] !== undefined && !q.ans[id]) { D.q = Q.pub(q.list[z.i]); D.can = 'answer'; } } }
      else { if (many && o && (q.who.includes(id) || gh)) D.q = Q.pub(o); if (a) { D.mine = a.a; if (M.cfg.fb === 'now' && !dk) D.fb = a.ok ? 1 : 0; } else if (q.tipper && q.tipper.includes(id)) { D.can = 'tip'; if (id in q.tips) D.mine = q.tips[id]; } else if (q.shared) D.can = q.turn ? (q.turn.p === id ? 'answer' : '') : q.who.includes(id) && !q.block.includes(id) ? 'buzz' : ''; else if (gh) D.can = 'answer'; else if (q.who.includes(id)) D.can = q.t0[id] === undefined ? 'ready' : 'answer'; }
      if (gh) D.ghost = 1; if (q.cut[id]) D.cut = q.cut[id]; if (q.hint[id]) D.hint = q.hint[id]; if (q.dbl[id]) D.dbl = 1; if (q.t0[id] !== undefined || gh) { const l = limit(M, id); D.end = q.shared ? 0 : l ? (gh ? q.at : q.t0[id]) + l : 0; D.lim = l; if (q.sprint && q.ans[id]) D.end = 0; }
      if (q.tipper && q.who.includes(id)) { D.tips = {}; for (const x of q.tipper) if (P(M, x).team === p.team && x in q.tips) D.tips[q.tips[x]] = (D.tips[q.tips[x]] || 0) + 1; } if (q.tipper) D.cap = q.who.includes(id) ? 1 : 0;
    }
    if (q && sh && !M.tr.includes('dark') && ph !== 'MATCH_RESULTS') { const a = q.ans[id]; if (a && q.of[id] !== undefined) { D.res = { ok: a.ok ? 1 : 0, part: a.part, none: a.none ? 1 : 0, ghost: a.ghost ? 1 : 0, g: q.gain[id] ? q.gain[id].pts : 0, parts: q.gain[id] ? q.gain[id].parts : [] }; D.mine = a.a; } if (q.of[id] !== undefined && new Set(q.who.map(x => q.of[x])).size > 1) D.rev = revOf(M, q.of[id]); }
    if (M.ph === 'MATCH_RESULTS') { D.win = M.win.includes(id) ? 1 : 0; D.sum = { ok: s.ok, bad: s.bad, none: s.none, best: s.best, ms: s.ms, cats: s.cats }; }
    return D;
  };
  /* pytania do omówienia po meczu: dla jednej osoby (z jej odpowiedziami) albo dla ekranu */
  E.review = (M, id) => { const out = []; for (const h of M.hist) { if (h.ans[id] && h.ans[id].all) { for (const x of h.ans[id].all) out.push({ ...revOf(M, x.i, { list: h.list, of: {}, ans: {} }), mine: x.a, ok: x.ok }); continue; } const l = id ? (h.of[id] !== undefined ? [h.of[id]] : []) : [...new Set(Object.values(h.of))]; for (const i of l) { const a = id && h.ans[id], r = { ...revOf(M, i, h) }; if (a) { r.mine = a.a; r.ok = a.ok; r.ms = a.ms; } else if (id) r.skip = 1; out.push(r); } } return out; };
  E.result = M => ({ id: M.id, mode: M.mode, exam: M.cfg.exam, ranked: M.cfg.ranked, at: M.at, end: M.end, bank: KV.BANKVER || '', win: M.win || [], teams: M.teams.length ? E.teamRank(M).map(t => ({ id: t.id, pts: t.pts, place: t.place })) : [], players: E.rank(M).map(r => { const p = P(M, r.id), s = M.S[r.id]; return { id: r.id, nick: p.nick, bot: p.bot ? 1 : 0, team: p.team, place: r.place, pts: s.pts, ok: s.ok, bad: s.bad, none: s.none, best: s.best, ms: s.ms, cats: s.cats, gone: p.gone ? 1 : 0 }; }) });
})();
