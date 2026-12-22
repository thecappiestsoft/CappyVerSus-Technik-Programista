/* Kapiboty: przeciwnicy sterowani przez program. Znają klucz, bo działają po stronie gospodarza; poziom ustala, jak często trafiają. */
(() => {
  const KV = globalThis.KV = globalThis.KV || {}, E = KV.engine, B = KV.bots = { SKILL: { 1: [.5, .65, 1], 2: [.7, .5, .8], 3: [.88, .32, .6] } }, plan = new Map();
  const R = Math.random, pick = l => l[Math.floor(R() * l.length)], mix = n => { const l = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  B.answer = (o, good, dead = []) => { if (good) return o.t === 'gap' ? o.key[0] : o.key; const n = (o.opts || []).length; if (o.t === 'gap') return '?'; if (o.t === 'multi') return [pick([...Array(n).keys()])]; if (o.t === 'pairs' || o.t === 'order') return mix(n); const l = [...Array(o.t === 'line' ? o.c.split('\n').length : n).keys()].filter(i => i !== o.key && !dead.includes(i)); return l.length ? pick(l) : o.key; };
  const luck = (lvl, d) => R() < B.SKILL[lvl][0] + (2 - d) * .12;
  /* wołane co takt przez sesję; zwraca true, gdy bot coś zrobił */
  B.run = (M, now, act) => {
    let hit = false; const bots = M.players.filter(p => p.bot && !p.gone); if (!bots.length) return false; if (plan.size > 400) plan.clear();
    for (const b of bots) {
      const once = (k, f) => { const key = M.id + b.id + k; if (!plan.has(key)) plan.set(key, f()); return plan.get(key); };
      if (M.ph === 'CHOICE' && M.ch && M.ch.who.includes(b.id) && !(b.id in M.ch.got)) { const t = once('c' + M.n + M.ch.k + (M.ch.info && M.ch.info.picks ? M.ch.info.picks.length : ''), () => M.ch.at + 900 + R() * 2200); if (now >= t) hit = !act({ type: 'choose', p: b.id, v: pick((M.ch.mine && M.ch.mine[b.id]) || M.ch.opts).v }) || hit; }
      if (M.ph !== 'QUESTION_ACTIVE') continue; const q = M.q, id = b.id, [, sp, sd] = B.SKILL[b.bot];
      if (q.sprint) { const z = q.sp[id]; if (q.ans[id] || q.t0[id] === undefined) continue; const t = once(`s${M.n}.${z.i}`, () => Math.max(now, z.lock) + q.list[z.i].est * 1000 * (sp * .7 + R() * sd * .4)); if (now >= t) hit = !act({ type: 'answer', p: id, i: z.i, a: B.answer(q.list[z.i], luck(b.bot, q.list[z.i].d)) }) || hit; continue; }
      const o = q.list[q.of[id]], T = o && o.lim ? Math.min(o.lim, o.est * 1000 * 1.2) : o ? o.est * 700 : 0; if (!o) continue;
      if (q.tipper && q.tipper.includes(id)) { if (id in q.tips) continue; if (now >= once('t' + M.n, () => q.at + T * (.2 + R() * .3))) hit = !act({ type: 'answer', p: id, a: B.answer(o, luck(b.bot, o.d)) }) || hit; continue; }
      if (q.shared) { if (q.turn) { if (q.turn.p === id && now >= once(`b${M.n}`, () => q.turn.t0 + 900 + R() * 1500)) hit = !act({ type: 'answer', p: id, a: B.answer(o, luck(b.bot, o.d), q.dead) }) || hit; } else if (q.who.includes(id) && !q.block.includes(id) && !q.ans[id] && now >= once('z' + M.n, () => q.t0all + T * (sp * .6 + R() * sd)) + (q.dead.length ? 1500 : 0)) hit = !act({ type: 'buzz', p: id }) || hit; continue; }
      if (E.ghost(M, id) || !q.who.includes(id) || q.ans[id] || q.t0[id] === undefined) continue; const lim = E.limit(M, id); let t = q.t0[id] + once(`q${M.n}.${q.stage || 0}`, () => T * (sp * .55 + R() * sd * .7)); if (lim) t = Math.min(t, q.t0[id] + lim * .96); if (now >= t) hit = !act({ type: 'answer', p: id, seq: M.n, a: B.answer(o, luck(b.bot, o.d), q.dead) }) || hit;
    }
    return hit;
  };
  B.NAMES = (KV.G && KV.G.bots) || ['Enter', 'Tabulator', 'Średnik', 'Kernel', 'Kursor', 'Klamra', 'Pixel'];
})();
