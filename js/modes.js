/* Cechy reguł (KV.traits) i rejestr trybów (KV.modes). Nowy tryb to wpis w rejestrze: nazwa, liczba graczy, ustawienia i lista cech; silnik zostaje bez zmian. */
(() => {
  const KV = globalThis.KV = globalThis.KV || {}, E = KV.engine, Q = KV.qs, T = KV.traits, S = (M, p) => M.S[p], P = (M, p) => M.players.find(x => x.id === p), sum = l => l.reduce((a, b) => a + b, 0), okOf = (M, p) => !!(M.q.ans[p] && M.q.ans[p].ok);
  const EX0 = KV.G && KV.G.exams[0] ? KV.G.exams[0].id : 'MIXED';
  /* działy do wyboru w trybach z kategoriami: najlepiej z zapasem pytań, a w małym zbiorze choćby z jednym */
  const secs = M => { const l = M.cfg.cats.length ? M.cfg.cats : Q.sections(M.cfg.exam), cnt = s => Q.count({ exam: M.cfg.exam, cats: [s], types: E.types(KV.modes.get(M.mode), M.cfg), src: M.cfg.src }), big = l.filter(s => cnt(s) >= 4); return big.length > 2 ? big : l.filter(s => cnt(s)); }, byMs = (M, l) => l.slice().sort((a, b) => M.q.ans[a].ms - M.q.ans[b].ms), note = E.note, teamOf = (M, p) => P(M, p).team;
  const spread = (M, q, sp, ds) => { ds.forEach(d => { const o = E.draw(M, { ...sp, d }); if (o) q.list.push(o); }); return q.list.length === ds.length; };

  /* ---- eliminacje i życia ---- */
  T.lives = {
    endless: 1, after(M) { const q = M.q, w = q.res.filter(p => !okOf(M, p) && !S(M, p).out), a = E.alive(M), die = w.filter(p => S(M, p).lives <= 1); if (a.length > 1 && die.length === a.length) return note(M, 'saved'); for (const p of w) { S(M, p).lives--; if (S(M, p).lives <= 0) E.drop(M, p); else note(M, 'life', { p, n: S(M, p).lives }); } },
    over: M => E.alive(M).length <= (M.players.length > 1 ? 1 : 0) || M.n >= 60, rank: (M, p) => [S(M, p).lives, S(M, p).pts],
  };
  T.ramp = { spec(M, sp) { const k = (M.n + 1) / M.N; sp.d = k <= .34 ? 1 : k <= .7 ? 2 : 3; } };
  T.elim = {
    endless: 1, after(M) { if (M.n % M.cfg.every) return; const k = M.x.king, l = E.alive(M).filter(p => p !== k || !M.tr.includes('king')).sort((a, b) => S(M, a).pts - S(M, b).pts || S(M, a).ok - S(M, b).ok || S(M, b).ms - S(M, a).ms), left = Math.max(1, Math.ceil((M.N - M.n) / M.cfg.every) + 1), all = E.alive(M).length; if (all < 2) return; l.slice(0, Math.min(l.length, Math.max(1, Math.ceil((all - 1) / left)))).forEach(p => E.drop(M, p)); },
    over: M => E.alive(M).length <= 1 || M.n >= 100, show: M => ({ dropIn: M.cfg.every - M.n % M.cfg.every }),
  };
  /* ---- pula nagród ---- */
  T.pot = { pre(M, who) { M.q.ord = byMs(M, who.filter(p => okOf(M, p))); }, score(M, p, c) { if (!c.ok) return; const i = M.q.ord.indexOf(p); c.base = [200, 100, 50][i] || 25; c.bonus = 0; } };

  /* ---- wybory przed pytaniem ---- */
  const afford = (M, p, l) => l.filter(v => v <= Math.max(50, S(M, p).pts)).map(v => ({ v }));
  T.risk = {
    choice(M) { if (M.cdone.includes('stake')) return; const who = E.alive(M); return { k: 'stake', who, opts: [0, 50, 100, 200, 'all'].map(v => ({ v })), mine: Object.fromEntries(who.map(p => [p, [...afford(M, p, [0, 50, 100, 200]), ...(S(M, p).pts > 200 ? [{ v: 'all' }] : [])]])), def: 0, sec: 15 }; },
    chosen(M, c) { if (c.k !== 'stake') return; M.x.stake = Object.fromEntries(Object.entries(c.got).map(([p, v]) => [p, v === 'all' ? S(M, p).pts : v || 0])); }, score(M, p, c) { const v = (M.x.stake || {})[p] || 0; if (v) c.add.push(['stake', c.ok ? v : -v]); }, show: M => ({ stake: M.ph === 'CHOICE' ? {} : M.x.stake || {} }),
  };
  T.board = {
    choice(M) { if (!M.cdone.includes('value')) return { k: 'value', who: E.alive(M), opts: [{ v: 1, n: 50 }, { v: 2, n: 100 }, { v: 3, n: 200 }], def: 2, sec: 15 }; }, chosen(M, c) { if (c.k === 'value') M.x.val = c.got; },
    deal(M, q, sp) { const v = M.x.val || {}, ds = [...new Set(q.who.map(p => v[p] || 2))].sort(); if (!spread(M, q, sp, ds)) { q.list.length = 0; return; } for (const p of M.players) q.of[p.id] = Math.max(0, ds.indexOf(v[p.id] || 2)); q.lv = ds; return true; }, score(M, p, c) { const b = { 1: 50, 2: 100, 3: 200 }[(M.x.val || {})[p] || 2]; c.base = Math.round(c.base * b / 100); },
  };
  T.dare = {
    choice(M) { if (!M.cdone.includes('dare')) return { k: 'dare', who: E.alive(M), opts: [{ v: 'main', n: 150 }, { v: 'safe', n: 60 }], def: 'safe', sec: 15 }; }, chosen(M, c) { if (c.k === 'dare') M.x.dare = c.got; },
    deal(M, q, sp) { const a = E.draw(M, { ...sp, d: 3 }), b = E.draw(M, { ...sp, d: 1, types: ['tf'] }); if (!a || !b) return; q.list.push(a, b); for (const p of M.players) q.of[p.id] = (M.x.dare || {})[p.id] === 'main' ? 0 : 1; return true; }, score(M, p, c) { const main = M.q.of[p] === 0; c.base = Math.round(c.base * (main ? 1.5 : .6)); if (main && !c.ok) c.add.push(['dare', -50]); },
  };
  T.hidden = {
    choice(M) { if (M.cdone.includes('hidden')) return; const l = secs(M), v = 50 * Q.int(M, 1, 6); M.x.hid = { sec: l[Q.int(M, 0, l.length - 1)], v }; return { k: 'hidden', who: E.alive(M), opts: [{ v: 'take' }, { v: 'pass' }], info: { sec: M.x.hid.sec, n: v }, def: 'pass', sec: 12 }; },
    chosen(M, c) { if (c.k === 'hidden') { M.x.take = c.who.filter(p => c.got[p] === 'take'); M.x.free = !M.x.take.length; } }, actors: M => M.x.free ? E.alive(M) : M.x.take.filter(p => !S(M, p).out), spec(M, sp) { const h = M.x.hid; if (!h) return; sp.sec = h.sec; sp.d = h.v < 150 ? 1 : h.v < 250 ? 2 : 3; sp.base = M.x.free ? 50 : h.v; sp.tags.push(M.x.free ? 'free' : 'hidden'); }, score(M, p, c) { if (!M.x.free && !c.ok) c.add.push(['hidden', -Math.round(M.x.hid.v / 2)]); },
  };
  T.auction = {
    choice(M) {
      if (!M.cdone.includes('bid')) { const who = E.alive(M); return { k: 'bid', secret: 1, who, opts: [0, 25, 50, 100, 150, 200].map(v => ({ v })), mine: Object.fromEntries(who.map(p => [p, afford(M, p, [0, 25, 50, 100, 150, 200])])), def: 0, sec: 15 }; }
      if (!M.cdone.includes('cat') && M.x.bid.p) return { k: 'cat', who: [M.x.bid.p], opts: Q.shuffle(M, secs(M)).slice(0, 4).map(v => ({ v })), sec: 15, info: { p: M.x.bid.p, n: M.x.bid.n } };
    },
    chosen(M, c) { if (c.k === 'bid') { M.x.sec = null; const n = Math.max(0, ...Object.values(c.got).map(v => v || 0)), l = Q.shuffle(M, c.who.filter(p => n && c.got[p] === n)).sort((a, b) => S(M, a).pts - S(M, b).pts); M.x.bid = { p: l[0] || null, n }; } if (c.k === 'cat') M.x.sec = c.got[c.who[0]] || c.opts[0].v; },
    spec(M, sp) { if (M.x.sec) sp.sec = M.x.sec; }, score(M, p, c) { const b = M.x.bid; if (b && b.p === p) c.add.push(['bid', c.ok ? b.n : -b.n]); }, show: M => ({ bid: M.x.bid }),
  };
  T.draft = {
    init(M) { M.x.dr = { picks: [], who: Q.shuffle(M, M.players.map(p => p.id)).slice(0, 6) }; while (M.x.dr.who.length < 4) M.x.dr.who.push(...M.x.dr.who.slice(0, 4 - M.x.dr.who.length)); },
    choice(M) { const d = M.x.dr, l = d.all || (d.all = secs(M)), i = d.picks.length; if (d.done) return; if (i >= Math.min(d.who.length, l.length - 1)) { d.done = 1; M.cfg.cats = d.picks.slice(); return; } return { k: 'draft', who: [d.who[i]], opts: l.filter(s => !d.picks.includes(s)).map(v => ({ v })), info: { picks: d.picks }, sec: 20 }; },
    chosen(M, c) { if (c.k === 'draft') M.x.dr.picks.push(c.got[c.who[0]] || c.opts[Q.int(M, 0, c.opts.length - 1)].v); }, show: M => ({ picks: M.x.dr.picks }),
  };
  T.ban = { choice(M) { if (M.x.ban || M.n) return; return { k: 'ban', who: E.alive(M), opts: Q.shuffle(M, secs(M)).slice(0, 6).map(v => ({ v })), sec: 20 }; }, chosen(M, c) { if (c.k !== 'ban') return; const n = {}; Object.values(c.got).forEach(v => { if (v) n[v] = (n[v] || 0) + 1; }); const l = c.opts.map(o => o.v), best = Math.max(0, ...l.map(s => n[s] || 0)), z = l.filter(s => (n[s] || 0) === best); M.x.ban = z[Q.int(M, 0, z.length - 1)]; M.cfg.cats = secs(M).filter(s => s !== M.x.ban); }, show: M => ({ ban: M.x.ban }) };

  /* ---- na zmianę i z przejęciem ---- */
  T.turn = {
    init(M) { const k = M.teams.length || M.players.length; M.N = Math.ceil(M.cfg.n / k) * k; M.x.m = {}; }, side(M, i) { if (!M.teams.length) return E.alive(M)[i % E.alive(M).length]; const t = M.teams[i % M.teams.length].id, l = E.members(M, t); if (!l.length) return null; return l[(M.x.m[t] = (M.x.m[t] || 0) + 1) % l.length]; },
    actors(M) { return [T.turn.side(M, M.n) || E.alive(M)[0]]; },
    reopen(M, now) { const q = M.q, p = q.who[0], a = q.ans[p]; if (q.stage || q.over || (a && a.ok)) return; if (!a) q.ans[p] = { a: null, ms: E.limit(M, p), ok: false, part: 0, none: 1 }; else a.part = 0; const opp = M.teams.length ? M.teams.map((t, i) => i).filter(i => M.teams[i].id !== teamOf(M, p)).map(i => T.turn.side(M, i)).filter(Boolean) : E.alive(M).filter(x => x !== p); if (!opp.length) return; q.stage = 1; if (a && Number.isInteger(a.a)) q.dead.push(a.a); q.who = [p, ...opp]; for (const x of opp) if (!M.seat || P(M, x).bot) q.t0[x] = now; if (M.seat) q.line = opp; return true; },
    score(M, p, c) { if (M.q.stage && c.ok && p !== M.q.who[0]) { c.base = M.teams.length ? 150 : 100; c.steal = 1; note(M, 'steal', { p }); } },
  };
  /* ---- buzzer: kto pierwszy, ten odpowiada ---- czas liczony po odjęciu zmierzonego opóźnienia łącza (najwyżej 300 ms) */
  T.buzz = {
    opened(M, now) { const q = M.q; q.shared = 1; q.opt = 1; q.block = []; q.t0all = now; q.held = 0; q.turn = null; return true; },
    press(M, a, now) { const q = M.q, p = a.p; if (!q.who.includes(p) || q.block.includes(p) || q.ans[p]) return 'block'; if (q.turn) return 'late'; const t = Math.max(q.t0all, now - Math.min(300, Math.max(0, a.adj || 0))); if (q.list[0].lim && t > q.t0all + q.list[0].lim) return 'late'; q.bz = q.bz || { list: [], until: now + (M.net ? 250 : 0) }; if (q.bz.list.some(x => x.p === p)) return 'twice'; q.bz.list.push({ p, t }); if (!M.net) T.buzz.resolve(M, now); return ''; },
    resolve(M, now) { const q = M.q, m = Math.min(...q.bz.list.map(x => x.t)), l = q.bz.list.filter(x => x.t === m), w = l[Q.int(M, 0, l.length - 1)]; q.bz = null; q.bms = w.t - q.t0all; q.held = now; q.turn = { p: w.p, t0: now, lim: q.list[0].t === 'gap' ? 20000 : 10000 }; },
    answered(M, p, r, now) { const q = M.q; q.ans[p] = { ...r, ms: q.bms }; q.turn = null; if (!r.ok) { q.ans[p].part = 0; q.block.push(p, ...(M.teams.length ? E.members(M, teamOf(M, p)).filter(x => x !== p) : [])); if (Number.isInteger(r.a)) q.dead.push(r.a); q.t0all += now - q.held; q.held = 0; } if (r.ok || q.who.every(x => q.block.includes(x) || !P(M, x).on)) E.close(M, now); return ''; },
    tick(M, now) { const q = M.q, g = M.net ? 700 : 0; if (q.turn) { if (now > q.turn.t0 + q.turn.lim + g || P(M, q.turn.p).gone) { T.buzz.answered(M, q.turn.p, { a: null, ok: false, part: 0, none: 1, ms: q.bms }, now); return true; } return false; } if (q.bz) { if (now >= q.bz.until) { T.buzz.resolve(M, now); return true; } return false; } if (q.list[0].lim && now > q.t0all + q.list[0].lim + (M.net ? 350 : 0)) { E.close(M, now); return true; } return false; },
  };
  /* ---- sprint: każdy ma własny czas i tę samą kolejność pytań ---- */
  T.sprint = {
    endless: 1, spec(M, sp) { sp.max = 30; }, deal(M, q, sp) { q.sprint = 1; q.sp = {}; q.spec = { types: sp.types, max: 30, strict: true }; const o = E.draw(M, q.spec); if (!o) return; q.list.push(o); for (const p of M.players) { q.of[p.id] = 0; q.sp[p.id] = { i: 0, ok: 0, n: 0, g: 0, last: null, lock: 0, res: [] }; } return true; },
    answer(M, a, now) { const q = M.q, p = a.p, z = q.sp[p]; if (q.ans[p]) return 'late'; if (a.i !== z.i) return 'old'; if (now - q.t0[p] > M.cfg.sprint * 1000 + 400) return 'late'; if (now < z.lock - 150) return 'early'; const o = q.list[z.i], v = Q.valid(o, a.a); if (v === null) return 'bad'; const g = Q.grade(o, v), ms = Math.max(0, now - (z.at || q.t0[p])); z.at = now; q.gain[p] = { pts: 0, parts: [] }; E.score(M, p, { ...o, lim: 0 }, { a: v, ms, ...g }); if (!g.ok) E.give(M, p, -50, []); z.g += q.gain[p].pts; z.last = { ok: g.ok ? 1 : 0, g: q.gain[p].pts }; z.n++; if (g.ok) z.ok++; z.res.push({ i: z.i, a: v, ok: g.ok ? 1 : 0 }); z.lock = now + (g.ok ? 0 : 1200); z.i++; if (!q.list[z.i]) { const n = E.draw(M, q.spec); if (n) q.list.push(n); else { q.ans[p] = { all: z.res }; T.sprint.fin(M, now); } } return ''; },
    fin(M, now) { const q = M.q; if (q.who.every(p => q.ans[p] || P(M, p).gone || (!P(M, p).on && now - (P(M, p).off || 0) > 20000))) { for (const p of q.who) { q.ans[p] = q.ans[p] || {}; q.ans[p].all = q.sp[p].res; } E.close(M, now); return true; } return false; },
    tick(M, now) { const q = M.q; let hit = false; for (const p of q.who) if (!q.ans[p] && q.t0[p] !== undefined && now >= q.t0[p] + M.cfg.sprint * 1000) { q.ans[p] = { all: q.sp[p].res }; hit = true; } return T.sprint.fin(M, now) || hit; }, over: M => M.n >= 1,
  };
  /* ---- sety ---- */
  T.sets = {
    endless: 1, init(M) { M.x.w = Object.fromEntries(M.players.map(p => [p.id, 0])); M.x.k = 0; M.x.no = 1; }, spec(M) { if (M.x.reset) { M.x.reset = 0; for (const p of M.players) { S(M, p.id).tot = (S(M, p.id).tot || 0) + S(M, p.id).pts; S(M, p.id).pts = 0; } } },
    after(M) { const x = M.x; if (++x.k < M.cfg.setLen) return; const a = E.alive(M), top = Math.max(...a.map(p => S(M, p).pts)), l = a.filter(p => S(M, p).pts === top); if (l.length > 1 && x.k < M.cfg.setLen + 5) return note(M, 'setTie'); const w = l.length === 1 ? l[0] : l.sort((p, r) => S(M, p).ms - S(M, r).ms)[0]; x.w[w]++; note(M, 'set', { p: w, n: x.no }); x.k = 0; x.no++; x.reset = 1; M.q.brk = 1; if (T.sets.over(M)) for (const p of M.players) S(M, p.id).pts += S(M, p.id).tot || 0; },
    over: M => Math.max(...Object.values(M.x.w)) >= Math.ceil(M.cfg.bo / 2) || M.n >= 90, rank: (M, p) => [M.x.w[p] || 0, S(M, p).pts], show: M => ({ sets: M.x.w, need: Math.ceil(M.cfg.bo / 2), setNo: M.x.no, setK: M.x.k, setLen: M.cfg.setLen }),
  };
  /* ---- król wzgórza ---- hill: classic, hold, rotate, chal, elim, team */
  const hill = M => KV.modes.get(M.mode).hill;
  T.king = {
    init(M) { M.x.king = null; M.x.hold = 0; M.x.ser = {}; }, deal(M, q, sp) { const k = M.x.king; if (!['rotate', 'chal'].includes(hill(M)) || !k || !q.who.includes(k)) return; if (!spread(M, q, sp, [sp.d || Q.int(M, 1, 2), 3])) { q.list.length = 0; return; } for (const p of M.players) q.of[p.id] = p.id === k ? 1 : 0; return true; },
    score(M, p, c) { if (p !== M.x.king || !c.ok) return; const h = hill(M); if (h === 'chal') c.base = 150; else c.add.push(['king', h === 'hold' ? 20 * Math.min(5, M.x.hold + 1) : h === 'rotate' ? 75 : 30]); },
    after(M) {
      const q = M.q, x = M.x, h = hill(M), was = x.king; let k = was; if (h === 'team') { const r = E.teamRank(M); k = r.length > 1 && r[1].place === 1 ? was : r[0].id; const l = q.res.filter(p => teamOf(M, p) === was); if (was && l.length && l.filter(p => okOf(M, p)).length * 2 >= l.length) { M.T[was].bonus += 40; note(M, 'hold', { t: was, n: 40 }); } }
      else if (h === 'classic' || h === 'elim') { const a = E.alive(M).sort((p, r) => S(M, r).pts - S(M, p).pts); if (a.length && S(M, a[0]).pts && (a.length < 2 || S(M, a[0]).pts > S(M, a[1]).pts)) k = a[0]; }
      else if (h === 'chal') { for (const p of q.res) { const z = x.ser[p] = x.ser[p] || [0, 0]; z[0] += okOf(M, p) ? 1 : 0; z[1] += q.ans[p].ms; } if (M.n % 3 === 0) { const l = E.alive(M).filter(p => x.ser[p] && p !== was).sort((p, r) => x.ser[r][0] - x.ser[p][0] || x.ser[p][1] - x.ser[r][1]); if (l.length && x.ser[l[0]][0] > (was && x.ser[was] ? x.ser[was][0] : 0)) k = l[0]; x.ser = {}; } }
      else if (!was || S(M, was).out || !okOf(M, was)) { const l = byMs(M, q.res.filter(p => p !== was && okOf(M, p))); if (l.length) k = l[0]; }
      if (k && k !== was) { x.king = k; x.hold = 0; note(M, 'crown', h === 'team' ? { t: k, was } : { p: k, was }); if (was && h !== 'team') E.give(M, k, 50, [['take', 50]]); } else if (k) { x.hold++; } if (h !== 'team' && k) S(M, k).hold++;
    },
    show: M => ({ king: M.x.king, hold: M.x.hold, hill: hill(M), serIn: hill(M) === 'chal' ? 3 - M.n % 3 : 0 }),
  };
  /* ---- drużyny ---- */
  T.captain = { actors(M) { const q = M.q; if (M.tb) return; const caps = M.teams.map(t => { const l = E.members(M, t.id); return l[Math.floor(M.n / 3) % Math.max(1, l.length)]; }).filter(Boolean); if (!M.seat) q.tipper = M.players.filter(p => !caps.includes(p.id) && !p.gone).map(p => p.id); return caps; } };
  T.relay = { init(M) { M.x.run = Object.fromEntries(M.teams.map(t => [t.id, 0])); }, actors: M => M.teams.map(t => { const l = E.members(M, t.id); return l[M.x.run[t.id] % Math.max(1, l.length)]; }).filter(Boolean), after(M) { for (const p of M.q.res) { const t = teamOf(M, p), n = E.members(M, t).length; if (!okOf(M, p)) { note(M, 'baton', { p }); continue; } if (++M.x.run[t] % n === 0) { M.T[t].bonus += 25 * n; note(M, 'lap', { t, n: 25 * n }); } } }, show: M => ({ run: M.x.run }) };
  T.tlives = {
    endless: 1, init(M) { for (const t of M.teams) M.T[t.id].lives = M.cfg.lives * Math.max(1, E.members(M, t.id).length); }, after(M) { const live = M.teams.filter(t => !M.T[t.id].out), left = {}; for (const t of live) left[t.id] = M.T[t.id].lives - M.q.res.filter(p => teamOf(M, p) === t.id && !okOf(M, p)).length; if (live.every(t => left[t.id] <= 0)) { const m = Math.max(...Object.values(left)); for (const t in left) if (left[t] === m) left[t] = 1; } for (const t of live) { M.T[t.id].lives = Math.max(0, left[t.id]); if (left[t.id] <= 0) { M.T[t.id].out = M.n; for (const p of E.members(M, t.id)) S(M, p).out = M.n; note(M, 'tout', { t: t.id }); M.q.brk = 1; } } },
    over: M => M.teams.filter(t => !M.T[t.id].out).length <= 1 || M.n >= 60,
  };
  /* ---- razem ---- */
  const share = M => { const r = M.q.res; return r.length ? r.filter(p => okOf(M, p)).length / r.length : 0; };
  T.boss = {
    init(M) { M.x.max = M.x.hp = Math.round(M.N * 65 * M.players.length); M.x.shield = 100; M.x.stage = 0; }, spec(M, sp) { const x = M.x, s = x.hp < x.max / 3 ? 2 : x.hp < x.max * 2 / 3 ? 1 : 0; if (s > x.stage) { x.stage = s; sp.d = 3; sp.mult *= 2; sp.tags.push('boss'); } },
    after(M) { const x = M.x, d = sum(M.q.res.map(p => (M.q.gain[p] || { pts: 0 }).pts)), l = Math.round(20 * (1 - share(M))); x.hp = Math.max(0, x.hp - d); x.shield = Math.max(0, x.shield - l); if (d) note(M, 'hit', { n: d }); if (l) note(M, 'loss', { n: l }); x.won = x.hp <= 0; }, over: M => M.x.hp <= 0 || M.x.shield <= 0 || M.n >= M.N, show: M => ({ hp: M.x.hp, max: M.x.max, shield: M.x.shield, bstage: M.x.stage }),
  };
  T.raid = { init(M) { M.x.st = 0; M.x.pr = 0; M.x.secs = Q.shuffle(M, secs(M)); }, spec(M, sp) { sp.sec = M.x.secs[M.x.st % M.x.secs.length]; }, after(M) { const x = M.x, f = share(M); x.pr = Math.max(0, x.pr + Math.round(45 * f) - Math.round(15 * (1 - f))); if (x.pr >= 100) { x.st++; x.pr = 0; note(M, 'stage', { n: x.st }); M.q.brk = 1; } x.won = x.st >= 3; }, over: M => M.x.won || M.n >= M.N, show: M => ({ st: M.x.st, pr: M.x.pr, stages: 3 }) };
  T.mission = { init(M) { M.x.ok = M.x.all = 0; }, after(M) { M.x.ok += M.q.res.filter(p => okOf(M, p)).length; M.x.all += M.q.res.length; M.x.won = M.x.all && 100 * M.x.ok / M.x.all >= M.cfg.goal; }, show: M => ({ mok: M.x.ok, mall: M.x.all, goal: M.cfg.goal }) };
  T.marathon = { init(M) { M.x.ok = M.x.all = 0; M.x.won = true; }, after(M) { M.x.ok += M.q.res.filter(p => okOf(M, p)).length; M.x.all += M.q.res.length; if (M.n % 10 === 0) { note(M, 'stage', { n: M.n / 10 }); M.q.brk = 1; } }, show: M => ({ mok: M.x.ok, mall: M.x.all, st: Math.floor(M.n / 10) }) };
  /* ---- nauka ---- */
  T.nopts = { score(M, p, c) { c.base = c.bonus = 0; c.add = []; } };
  T.again = { init(M) { M.x.again = []; }, deal(M, q) { if (M.n < M.N || !M.x.again.length) return; const e = Q.get(M.x.again.shift()); if (!e) return; const o = Q.prepare(M, e); o.lim = 0; q.list.push(o); for (const p of M.players) q.of[p.id] = 0; q.tags.push('again'); return true; }, after(M) { if (M.players.length === 1 && M.n < M.N * 3 && !okOf(M, M.players[0].id)) M.x.again.push(M.q.list[M.q.of[M.players[0].id]].id); }, over: M => M.n >= M.N && !M.x.again.length };
  T.exam = { init(M) { if (M.cfg.exam === 'MIXED') M.cfg.exam = EX0; const mix = Q.mix(M.cfg.exam), all = sum(Object.values(mix)), l = Object.entries(mix).map(([s, n]) => ({ s, w: n * M.N / all })), out = []; l.forEach(x => { x.n = Math.floor(x.w); }); l.sort((a, b) => b.w - b.n - a.w + a.n); for (let i = 0; sum(l.map(x => x.n)) < M.N; i++) l[i % l.length].n++; l.forEach(x => { for (let i = 0; i < x.n; i++) out.push(x.s); }); M.x.plan = Q.shuffle(M, out); }, spec(M, sp) { sp.sec = M.x.plan[M.n]; }, show: () => ({ pass: 50 }) };
  T.dark = {};
  /* ---- impreza ---- */
  T.double = { spec(M, sp) { if ((M.n + 1) % 4 === 0) { sp.mult *= 2; sp.tags.push('x2'); } } };
  T.streak = { score(M, p, c) { const n = Math.min(5, S(M, p).str - 1); if (c.ok && n > 0) c.add.push(['streak', 15 * n]); } };
  T.comeback = { pre(M) { M.q.lead = Math.max(...M.players.map(p => S(M, p.id).pts)); }, score(M, p, c) { if (c.ok && M.n > 3 && M.q.lead - S(M, p).pts >= 200) c.add.push(['comeback', 25]); } };
  T.mastery = { init(M) { M.x.mast = {}; }, score(M, p, c) { const z = M.x.mast[p] = M.x.mast[p] || {}; z[c.o.s] = c.ok ? (z[c.o.s] || 0) + 1 : 0; if (z[c.o.s] === 3) { z[c.o.s] = 0; c.add.push(['mastery', 30]); } } };
  T.series = { spec(M, sp) { const x = M.x; if (M.n % 5 === 0 || !x.sec) { const l = secs(M).filter(s => s !== x.sec); x.sec = l[Q.int(M, 0, l.length - 1)] || x.sec; } sp.sec = x.sec; sp.tags.push('series'); }, score(M, p, c) { const n = Math.min(5, S(M, p).str - 1); if (c.ok && n > 0) c.add.push(['streak', 25 * n]); }, show: M => ({ sec: M.x.sec, serK: M.n % 5 || 5 }) };
  T.chaos = {
    RULES: ['fast', 'slow', 'double', 'all', 'short', 'puzzle', 'last', 'even'], spec(M, sp) { const x = M.x; if (M.n % 3 === 0) { const l = T.chaos.RULES.filter(r => r !== x.rule && !(M.cfg.time === 0 && ['fast', 'slow', 'short'].includes(r))); x.rule = l[Q.int(M, 0, l.length - 1)]; } const r = x.rule; sp.tags.push('c-' + r); if (r === 'double') sp.mult *= 2; if (r === 'short') sp.time = .6; if (r === 'puzzle') sp.types = ['multi', 'pairs', 'order', 'gap']; },
    pre(M) { const l = E.rank(M).filter(r => !S(M, r.id).out); M.q.low = l.slice(Math.floor(l.length / 2)).map(r => r.id); }, score(M, p, c) { const r = M.x.rule, sp = E.speed(100, c.ms, c.lim || 1); if (r === 'fast' && c.ok) c.bonus = sp; if (r === 'slow' && c.ok) c.bonus = 100 - sp; if (r === 'even') { c.bonus = 0; if (c.ok) c.base = 150; } if (r === 'all') { if (c.ok) c.base = 200; else { c.base = 0; c.add.push(['chaos', -100]); } c.bonus = 0; } if (r === 'last' && c.ok && M.q.low.includes(p) && M.n > 1) c.mult *= 2; }, show: M => ({ rule: M.x.rule, ruleIn: 3 - M.n % 3 }),
  };
  T.sudden = { endless: 1, init(M) { M.tb = { left: M.players.map(p => p.id), k: 0, max: 20, rank: {}, end: false }; } };
  /* ---- turniej ---- wszystkie pary grają naraz na tych samych pytaniach, więc klasa kończy rundę w kilka minut */
  const bracket = l => { let n = 1; while (n < l.length) n *= 2; let ord = [0]; while (ord.length < n) { const k = ord.length * 2; ord = ord.flatMap(i => [i, k - 1 - i]); } const r = []; for (let i = 0; i < n; i += 2) r.push({ a: l[ord[i]] || null, b: l[ord[i + 1]] || null, w: null }); return r.map(x => x.a ? x : { a: x.b, b: null, w: null }); };
  T.cup = {
    endless: 1, bracket, init(M) { const x = M.x, l = Q.shuffle(M, M.players.map(p => p.id)); x.rp = {}; x.k = 0; x.br = []; if (KV.modes.get(M.mode).groups) { const g = Math.max(2, Math.round(l.length / 4)); x.gr = Array.from({ length: g }, (_, i) => l.filter((_, k) => k % g === i)); } else x.br.push(bracket(l)); },
    after(M) {
      const x = M.x, q = M.q; for (const p of q.res) { const z = x.rp[p] = x.rp[p] || [0, 0, 0]; z[0] += (q.gain[p] || { pts: 0 }).pts; z[1] += okOf(M, p) ? 1 : 0; z[2] -= q.ans[p].ms; } x.k++; const G = x.gr && !x.grDone; if (x.k < M.cfg.cupq * (G ? 2 : 1)) return; x.k = 0; M.q.brk = 1;
      const val = p => p && !P(M, p).gone && !S(M, p).out ? x.rp[p] || [0, 0, -1e9] : [-1, 0, 0], better = (a, b) => { const u = val(a), v = val(b); for (let i = 0; i < 3; i++) if (u[i] !== v[i]) return v[i] - u[i]; return Q.rnd(M) - .5; }; let win;
      if (G) { x.grDone = 1; x.gr = x.gr.map(g => g.slice().sort(better)); x.grp = Object.fromEntries(Object.entries(x.rp).map(([p, z]) => [p, z[0]])); const a = x.gr.map(g => g[0]), b = x.gr.map(g => g[1]).filter(Boolean); for (const g of x.gr) g.slice(2).forEach(p => { if (!S(M, p).out) E.drop(M, p); }); win = [...a, ...b]; x.br.push(bracket(win)); }
      else { const r = x.br[x.br.length - 1]; for (const m of r) { m.sa = m.a ? val(m.a)[0] : 0; m.sb = m.b ? val(m.b)[0] : 0; m.w = !m.b ? m.a : [m.a, m.b].sort(better)[0]; const lo = m.w === m.a ? m.b : m.a; if (lo && !S(M, lo).out) E.drop(M, lo); } win = r.map(m => m.w); if (win.length > 1) { const n = []; for (let i = 0; i < win.length; i += 2) n.push({ a: win[i], b: win[i + 1] || null, w: null }); x.br.push(n); } else x.champ = win[0]; }
      note(M, 'cup', { n: x.br.length }); x.rp = {};
    },
    over: M => !!M.x.champ || E.alive(M).length <= 1 || M.n >= 100, show: M => ({ br: M.x.br, gr: M.x.gr, grDone: M.x.grDone, rp: Object.fromEntries(Object.entries(M.x.rp).map(([p, z]) => [p, z[0]])), cupK: M.x.k, cupN: M.cfg.cupq * (M.x.gr && !M.x.grDone ? 2 : 1) }),
  };

  /* ================= rejestr ================= */
  const R = KV.modes = { list: [], map: {}, fams: {
    duel: ['1 na 1|1 v 1', 'Dwie osoby, te same pytania.|Two players, the same questions.'], koth: ['Król wzgórza|King of the hill', 'Zdobądź koronę i ją utrzymaj.|Take the crown and hold it.'], ffa: ['Każdy na każdego|Free for all', 'Od dwóch osób do całej klasy.|From two players to a whole class.'], teams: ['Drużyny|Teams', 'Punkty wpadają do wspólnego worka.|Points go into one shared pot.'],
    coop: ['Razem|Together', 'Wspólna wygrana albo wspólna porażka.|Win together or lose together.'], train: ['Trening|Training', 'Spokojna nauka z wyjaśnieniami.|Calm practice with explanations.'], party: ['Impreza|Party', 'Zwariowane zasady i ryzyko.|Wild rules and risk.'], cup: ['Turniej|Tournament', 'Drabinka od pierwszej rundy do finału.|A bracket from round one to the final.'],
  }, get(id) { const m = R.map[id]; if (!m) throw new Error('nie ma trybu ' + id); return m; }, register(m) { R.map[m.id] = { traits: [], opts: [], ...m, fam: m.id.split('.')[0] }; R.list.push(R.map[m.id]); }, of: f => R.list.filter(m => m.fam === f) };
  const A = ['n', 'time', 'speed'], NOTF = ['single', 'gap', 'line'], reg = (id, name, desc, min, max, o = {}) => R.register({ id, name, desc, min, max, ...o });
  reg('duel.classic', 'Klasyczny|Classic', 'Te same pytania, punkty za wiedzę i trochę za szybkość.|The same questions, points for knowledge and a little for speed.', 2, 2, { opts: A, def: { n: 10 }, late: false });
  reg('duel.sets', 'Do dwóch lub trzech setów|Best of 3 or 5', 'Krótkie sety. Remis w secie przedłuża go o kolejne pytanie.|Short sets. A tied set goes on for another question.', 2, 2, { traits: ['sets'], opts: ['bo', 'setLen', 'time', 'speed'], late: false });
  reg('duel.turns', 'Na zmianę|Taking turns', 'Odpowiada jedna osoba. Po błędzie druga może przejąć pytanie.|One player answers. After a mistake the other can steal the question.', 2, 2, { traits: ['turn'], types: NOTF, opts: ['n', 'time'], def: { speed: 0 }, late: false });
  reg('duel.buzz', 'Buzzer|Buzzer', 'Kto pierwszy się zgłosi, odpowiada. Błąd blokuje do końca pytania.|First to buzz answers. A mistake locks you out of the question.', 2, 2, { traits: ['buzz'], types: NOTF, opts: ['n', 'time'], def: { speed: 25 }, late: false });
  reg('duel.nomiss', 'Bez pomyłki|No mistakes', 'Każdy błąd zabiera życie, a pytania są coraz trudniejsze.|Every mistake costs a life and questions get harder.', 2, 2, { traits: ['lives', 'ramp'], opts: ['lives', 'time'], def: { n: 12, lives: 3 }, late: false });
  reg('duel.mirror', 'Lustro|Mirror', 'Równe warunki: bez jokerów, dodatków i forów. Liczy się poprawność i czas.|Equal terms: no jokers, extras or handicap. Accuracy and time decide.', 2, 2, { opts: ['n', 'time'], lock: { jokers: [], mods: [], speed: 50, tie: 'stats' }, hand: false, late: false });
  reg('koth.classic', 'Klasyczny|Classic', 'Koronę nosi lider punktów. Dobra odpowiedź króla daje mu premię, a przejęcie korony 50 punktów.|The points leader wears the crown. A correct king earns a bonus; taking the crown gives 50 points.', 2, 60, { traits: ['king'], hill: 'classic', opts: A });
  reg('koth.hold', 'Utrzymaj szczyt|Hold the hill', 'Król spada po błędzie, jeśli ktoś odpowie dobrze. Premia rośnie z każdą rundą na szczycie.|The king falls after a mistake if someone else is right. The bonus grows every round on top.', 2, 60, { traits: ['king'], hill: 'hold', opts: A, def: { speed: 25 } });
  reg('koth.rotate', 'Trudniej na szczycie|Harder at the top', 'Król dostaje trudniejsze pytanie. Poprawna odpowiedź to duża premia, błąd oddaje koronę.|The king gets a harder question. Right means a big bonus, wrong gives the crown away.', 2, 60, { traits: ['king'], hill: 'rotate', opts: A });
  reg('koth.chal', 'Król i pretendenci|King and challengers', 'Co trzy pytania najlepsza osoba z reszty może zdetronizować króla.|Every three questions the best challenger may dethrone the king.', 3, 60, { traits: ['king'], hill: 'chal', opts: A, def: { n: 12 } });
  reg('koth.elim', 'Spadanie ze wzgórza|Falling off the hill', 'Co kilka pytań odpada osoba z najniższym wynikiem. Król jest bezpieczny.|Every few questions the lowest player drops out. The king is safe.', 3, 60, { traits: ['king', 'elim'], hill: 'elim', opts: ['n', 'every', 'time', 'speed'], def: { n: 14 }, late: false });
  reg('koth.team', 'Drużynowy|Team hill', 'Koronę nosi prowadząca drużyna. Za utrzymanie dostaje 40 punktów co pytanie.|The leading team wears the crown and gets 40 points per question for holding it.', 4, 60, { traits: ['king'], hill: 'team', teams: 1, opts: ['teams', ...A] });
  reg('ffa.classic', 'Klasyczny|Classic', 'Wszyscy odpowiadają naraz. Punkty za poprawność i szybkość.|Everyone answers at once. Points for being right and fast.', 2, 60, { opts: A });
  reg('ffa.sprint', 'Sprint|Sprint', 'Jak najwięcej pytań w stałym czasie. Dobra odpowiedź +100, zła −50.|As many questions as you can in a fixed time. Right +100, wrong −50.', 1, 60, { traits: ['sprint'], types: ['single', 'tf'], opts: ['sprint'], lock: { speed: 0, time: 0, jokers: [] }, late: false });
  reg('ffa.survival', 'Przetrwanie|Survival', 'Masz kilka żyć. Błąd zabiera jedno. Wygrywa ostatnia osoba w grze.|You have a few lives. A mistake costs one. Last one standing wins.', 2, 60, { traits: ['lives'], opts: ['lives', 'time'], late: false });
  reg('ffa.elim', 'Odpadanie|Knockout', 'Co kilka pytań odpada najniższy wynik.|Every few questions the lowest score drops out.', 3, 60, { traits: ['elim'], opts: ['n', 'every', 'time', 'speed'], def: { n: 12 }, late: false });
  reg('ffa.last', 'Ostatnia odpowiedź|Last answer', 'Pytania są coraz trudniejsze, a życia tylko dwa.|Questions keep getting harder and you have only two lives.', 2, 60, { traits: ['lives', 'ramp'], opts: ['lives', 'n', 'time'], def: { lives: 2, n: 12 }, late: false });
  reg('ffa.pot', 'Pula nagród|Prize pot', 'Najszybsza dobra odpowiedź bierze 200, następne 100, 50 i 25.|The fastest correct answer takes 200, the next ones 100, 50 and 25.', 2, 60, { traits: ['pot'], opts: ['n', 'time'], lock: { speed: 0 } });
  reg('ffa.board', 'Łatwe czy trudne|Easy or hard', 'Przed pytaniem wybierasz poziom: 50, 100 albo 200 punktów.|Before each question choose a level: 50, 100 or 200 points.', 1, 60, { traits: ['board'], opts: A, lock: { diff: [] } });
  reg('ffa.draft', 'Wybór kategorii|Category draft', 'Gracze kolejno wybierają działy, z których będą pytania. Dział można wziąć tylko raz.|Players take turns picking the topics. Each topic can be taken once.', 2, 60, { traits: ['draft'], opts: A });
  reg('teams.sum', 'Wszyscy odpowiadają|Everyone answers', 'Każda osoba odpowiada sama, a punkty idą do drużyny. Od 2 na 2 w górę.|Each player answers alone and points go to the team. From 2 v 2 up.', 4, 60, { teams: 1, opts: ['teams', ...A] });
  reg('teams.captain', 'Kapitan|Captain', 'Liczy się odpowiedź kapitana. Reszta podpowiada. Kapitan zmienia się co trzy pytania.|The captain’s answer counts, the others advise. The captain changes every three questions.', 4, 60, { teams: 1, single: 1, traits: ['captain'], types: ['single', 'tf', 'line'], opts: ['teams', ...A] });
  reg('teams.relay', 'Sztafeta|Relay', 'Odpowiada jedna osoba z drużyny. Pałeczka idzie dalej dopiero po dobrej odpowiedzi.|One runner per team answers. The baton moves on only after a correct answer.', 4, 60, { teams: 1, single: 1, traits: ['relay'], opts: ['teams', ...A], def: { n: 12 } });
  reg('teams.steal', 'Przejęcie|Steal', 'Drużyny odpowiadają na zmianę. Po błędzie przeciwnicy walczą o 150 punktów.|Teams take turns. After a mistake opponents play for 150 points.', 4, 60, { teams: 1, single: 1, traits: ['turn'], types: NOTF, opts: ['teams', 'n', 'time'], def: { speed: 0, n: 12 } });
  reg('teams.buzz', 'Buzzer drużynowy|Team buzzer', 'Pierwsza osoba z buzzerem odpowiada za drużynę. Błąd blokuje całą drużynę.|The first to buzz answers for the team. A mistake locks the whole team.', 4, 60, { teams: 1, single: 1, traits: ['buzz'], types: NOTF, opts: ['teams', 'n', 'time'], def: { speed: 25 } });
  reg('teams.lives', 'Wspólne życia|Shared lives', 'Drużyna ma jedną pulę żyć. Każdy błąd ją zmniejsza.|The team shares one pool of lives. Every mistake drains it.', 4, 60, { teams: 1, traits: ['tlives'], opts: ['teams', 'lives', 'time'], late: false });
  reg('coop.boss', 'Wielki Bug|The Big Bug', 'Dobre odpowiedzi zadają obrażenia, błędy osłabiają wspólną tarczę.|Correct answers deal damage, mistakes weaken the shared shield.', 1, 60, { coop: 1, traits: ['boss'], opts: A, def: { n: 12 } });
  reg('coop.raid', 'Wyprawa|Raid', 'Trzy etapy, każdy z innego działu. Błędy cofają pasek postępu.|Three stages, each on a different topic. Mistakes push the bar back.', 1, 60, { coop: 1, traits: ['raid'], opts: ['n', 'time'], def: { n: 15, speed: 0 } });
  reg('coop.mission', 'Misja|Mission', 'Wspólnie osiągnijcie ustalony procent dobrych odpowiedzi.|Reach the target share of correct answers together.', 1, 60, { coop: 1, traits: ['mission'], opts: ['n', 'goal', 'time'], def: { n: 12, speed: 0 } });
  reg('coop.marathon', 'Maraton|Marathon', 'Długa seria pytań. Liczy się suma dobrych odpowiedzi.|A long run of questions. The total of correct answers counts.', 1, 60, { coop: 1, traits: ['marathon'], opts: ['n', 'time'], def: { n: 30, speed: 0, board: 10 } });
  const TR = { comp: false, ranked: false };
  reg('train.calm', 'Bez presji|No pressure', 'Bez czasu, z wyjaśnieniem od razu. Błędne pytania wracają na końcu.|No timer, explanations right away. Missed questions come back at the end.', 1, 1, { ...TR, traits: ['nopts', 'again'], opts: ['n'], lock: { time: 0, speed: 0, auto: 0, explain: 'q' }, def: { jokers: ['hint'] } });
  reg('train.timed', 'Na czas|Timed', 'Pytania z limitem czasu i wynikiem do pobicia.|Timed questions and a score to beat.', 1, 1, { ...TR, opts: A });
  reg('train.exam', 'Mini egzamin|Mini exam', 'Układ działów jak na egzaminie, 90 sekund na pytanie, wynik i wyjaśnienia na końcu. Próg 50%.|Topics in exam proportions, 90 seconds per question, results and explanations at the end. Pass mark 50%.', 1, 1, { ...TR, traits: ['exam', 'dark'], types: ['single'], opts: ['n'], def: { n: 20, exam: EX0 }, lock: { time: 90, speed: 0, explain: 'match', jokers: [], mods: [], cats: [], diff: [], auto: 0 } });
  reg('train.shared', 'Wspólna nauka|Learning together', 'Kilka osób odpowiada, wszyscy widzą wyjaśnienie. Bez punktów.|Several people answer and everyone sees the explanation. No points.', 2, 60, { ...TR, traits: ['nopts'], opts: ['n', 'time'], def: { speed: 0, time: 0 } });
  reg('train.weak', 'Moje słabe tematy|My weak topics', 'Pytania z działów, które idą ci najgorzej. Potrzebna historia odpowiedzi na tym urządzeniu.|Questions from your weakest topics. Needs answer history on this device.', 1, 1, { ...TR, traits: ['nopts', 'again'], need: 'weak', opts: ['n'], lock: { time: 0, speed: 0, auto: 0, explain: 'q' }, def: { jokers: ['hint'] } });
  reg('train.mist', 'Powtórka błędów|Mistake review', 'Tylko pytania, na które ostatnia odpowiedź była zła.|Only questions you got wrong last time.', 1, 1, { ...TR, traits: ['nopts', 'again'], need: 'mist', opts: ['n'], lock: { time: 0, speed: 0, auto: 0, explain: 'q' }, def: { jokers: ['hint'] } });
  reg('party.chaos', 'Chaos|Chaos', 'Co trzy pytania losuje się nowa zasada punktacji.|Every three questions a new scoring rule is drawn.', 2, 60, { traits: ['chaos'], opts: ['n', 'time'], def: { n: 12, speed: 25 }, ranked: false });
  reg('party.risk', 'Ryzyko|Risk', 'Przed pytaniem stawiasz punkty. Dobra odpowiedź je podwaja, zła zabiera.|Stake points before each question. Right doubles the stake, wrong loses it.', 1, 60, { traits: ['risk'], opts: A, def: { speed: 0 }, ranked: false });
  reg('party.auction', 'Aukcja kategorii|Category auction', 'Licytujcie prawo wyboru działu. Stawka wraca albo przepada razem z odpowiedzią.|Bid for the right to choose the topic. The bid is won or lost with the answer.', 2, 60, { traits: ['auction'], opts: A, def: { speed: 0 }, ranked: false });
  reg('party.dare', 'Odpowiedź albo wyzwanie|Answer or play safe', 'Trudne pytanie za 150 z ryzykiem straty albo łatwe zadanie za 60.|A hard question for 150 with a risk of loss, or an easy task for 60.', 1, 60, { traits: ['dare'], opts: A, def: { speed: 0 }, lock: { diff: [] }, ranked: false });
  reg('party.hidden', 'Ukryte pytanie|Hidden question', 'Widzisz tylko dział i wartość. Bierzesz czy odpuszczasz?|You see only the topic and the value. Take it or pass?', 1, 60, { traits: ['hidden'], opts: ['n', 'time'], lock: { speed: 0, diff: [] }, ranked: false });
  reg('party.ban', 'Kategoria zakazana|Banned category', 'Na początku głosujecie, który dział wypada z gry.|You vote at the start for the topic to throw out.', 2, 60, { traits: ['ban'], opts: A });
  reg('party.series', 'Serie|Streaks', 'Po pięć pytań z jednego działu. Rosnąca premia za odpowiedzi bez błędu.|Five questions in a row from one topic. A growing bonus for a clean streak.', 1, 60, { traits: ['series'], opts: A, def: { speed: 0 } });
  reg('party.dark', 'W ciemno|In the dark', 'Bez wyników i podpowiedzi w trakcie. Wszystko odsłania się na końcu.|No scores or feedback during play. Everything is revealed at the end.', 1, 60, { traits: ['dark'], opts: A, lock: { explain: 'match' } });
  reg('party.sudden', 'Nagła śmierć|Sudden death', 'Kto się pomyli, gdy ktoś inny odpowie dobrze, odpada od razu.|Anyone who is wrong while someone else is right drops out at once.', 2, 60, { traits: ['sudden'], opts: ['time'], late: false });
  reg('cup.knockout', 'Drabinka|Knockout bracket', 'Pary grają jednocześnie na tych samych pytaniach. Kto przegra, kibicuje.|Pairs play at the same time on the same questions. Losers become fans.', 3, 60, { traits: ['cup'], opts: ['cupq', 'time', 'speed'], late: false });
  reg('cup.groups', 'Grupy i play-off|Groups and play-offs', 'Najpierw grupy, z każdej awansują dwie osoby, potem drabinka.|Groups first, two players advance from each, then the bracket.', 6, 60, { traits: ['cup'], groups: 1, opts: ['cupq', 'time', 'speed'], late: false });
})();
