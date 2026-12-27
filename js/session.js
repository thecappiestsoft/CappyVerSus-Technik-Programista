/* Sesja meczu po stronie gospodarza: trzyma M, zegar, boty, zapis na wypadek odświeżenia i kończy mecz wpisem do statystyk. Ekran i pokój tylko nasłuchują. */
(() => {
  const KV = globalThis.KV, E = KV.engine, S = KV.session = { M: null, meta: null }, subs = new Set(), SKEY = KV.G.id + '.match'; let worker = null, timer = 0, t0 = Date.now(), p0 = performance.now(), sig = '', saveT = 0;
  /* zegar nie cofa się przy zmianie godziny w systemie */
  S.now = () => Math.round(t0 + performance.now() - p0); S.on = f => { subs.add(f); return () => subs.delete(f); }; const emit = k => subs.forEach(f => f(k));
  const beat = on => { if (!on) { clearInterval(timer); if (worker) worker.terminate(); worker = null; timer = 0; return; } if (timer) return; timer = setInterval(step, 100); /* karta w tle zwalnia zwykły zegar, wątek roboczy nie */ try { worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),100)'], { type: 'text/javascript' }))); worker.onmessage = step; } catch (e) { worker = null; } };
  let last = 0; function step() { const M = S.M; if (!M || S.done) return; const now = S.now(); if (now - last < 60) return; last = now; if (S.hook) S.hook(now); let hit = E.tick(M, now); if (KV.bots.run(M, now, a => E.act(M, a, now))) hit = true; if (hit) changed(); }
  const save = () => { try { sessionStorage.setItem(SKEY, JSON.stringify({ M: S.M, meta: S.meta, at: S.now() })); } catch (e) { /* mecz trwa dalej, tylko bez zapisu */ } };
  const changed = () => { const M = S.M; if (!M) return; if (['MATCH_RESULTS', 'ABORTED'].includes(M.ph) && !S.done) finish(); emit('change'); if (S.M === M && !S.meta.net) { clearTimeout(saveT); saveT = setTimeout(save, 150); } };
  S.act = a => { if (!S.M) return 'closed'; const r = E.act(S.M, a, S.now()); if (!r || a.type === 'answer') changed(); return r; };
  /* opts: mode, cfg, players [{id,nick,look,team,bot,hand,me}], teams, net, seat, daily, seed */
  S.start = o => { S.stop(true); const seed = o.seed === undefined ? (Math.random() * 2 ** 31) | 0 : o.seed, now = S.now(), hum = o.players.filter(p => !p.bot); S.M = E.create({ id: 'm' + now.toString(36) + (seed >>> 0).toString(36).slice(0, 4), mode: o.mode, cfg: o.cfg, players: o.players, teams: o.teams || [], seed, net: !!o.net, seat: !o.net && hum.length > 1, now }); const me = o.players.find(p => p.me) || (hum.length === 1 && !o.net ? hum[0] : null); S.meta = { me: me ? me.id : null, net: !!o.net, daily: o.daily || '', opts: o }; S.done = null; last = 0; E.start(S.M, now); beat(true); changed(); return S.M; };
  S.resume = d => { S.M = d.M; S.meta = d.meta; S.done = null; const now = S.now(); if (S.M.ph !== 'PAUSED') E.act(S.M, { type: 'pause' }, Math.max(S.M.at, Math.min(now, d.at || now))); beat(true); changed(); };
  /* odświeżenie zaraz po ruchu: ostatni stan zapisujemy przy zamykaniu strony */
  if (globalThis.addEventListener) addEventListener('pagehide', () => { if (S.M && S.meta && !S.meta.net && !S.done) save(); });
  S.saved = () => { try { const d = JSON.parse(sessionStorage.getItem(SKEY)); return d && d.M && d.M.v === 1 && !['MATCH_RESULTS', 'ABORTED'].includes(d.M.ph) ? d : null; } catch (e) { return null; } };
  S.forget = () => { clearTimeout(saveT); try { sessionStorage.removeItem(SKEY); } catch (e) { /* nic */ } };
  S.stop = keep => { beat(false); S.M = null; S.done = null; if (!keep) S.meta = null; S.forget(); };
  function finish() { const M = S.M; S.done = { res: E.result(M), rec: null, season: false }; beat(false); setTimeout(() => { if (S.done || !S.M) S.forget(); }, 200); if (M.ph === 'ABORTED') return; const me = S.meta.me; if (me && M.S[me]) { S.done.rec = KV.store.record(S.done.res, me, E.review(M, me), { hold: M.S[me].hold, room: S.meta.net, daily: S.meta.daily }); KV.store.save(); } if (S.onEnd) S.onEnd(S.done); }
  /* czyimi oczami patrzy to urządzenie */
  S.eyes = () => { const M = S.M; if (!M) return null; if (M.seat) { const p = E.seatNow(M); return p && !E.player(M, p).bot ? p : null; } return S.meta.me; };
})();
