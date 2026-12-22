/* Sezon klasy: ranking prowadzony na urządzeniu gospodarza. Osoba = pseudonim, bez kont. Punkty za miejsca, Elo tylko w rankingowych pojedynkach. */
(() => {
  const KV = globalThis.KV = globalThis.KV || {}, S = KV.season = { PTS: [10, 8, 6, 5, 4, 3, 2, 1], K: 32 }, key = S.key = n => String(n).normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' '), n0 = (x, a = 0, b = 1e9) => Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : a, txt = (x, n) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) : '';
  S.create = name => ({ name: txt(name, 60) || 'Sezon', at: Date.now(), rows: {}, log: [], done: [] });
  const row = (s, nick) => s.rows[key(nick)] = s.rows[key(nick)] || { nick, pts: 0, games: 0, wins: 0, ok: 0, all: 0, elo: 1000, eg: 0 };
  S.expect = (a, b) => 1 / (1 + 10 ** ((b - a) / 400)); S.elo = (a, b, score, k = S.K) => { const d = Math.round(k * (score - S.expect(a, b))); return [a + d, b - d]; };
  /* wynik meczu (E.result) liczy się raz; boty i mecze bez rywalizacji nie wchodzą */
  S.add = (s, res) => {
    if (!res || s.done.includes(res.id) || res.mode.startsWith('train.')) return false; const l = res.players.filter(p => !p.bot && p.ok + p.bad + p.none > 0), seen = new Set(), coop = res.mode.startsWith('coop.'); if (l.length < (coop ? 1 : 2)) return false; const TP = Object.fromEntries(res.teams.map(t => [t.id, t.place])), won = new Set(res.win);
    for (const p of l) { if (!key(p.nick) || seen.has(key(p.nick))) continue; seen.add(key(p.nick)); const r = row(s, txt(p.nick, 24)), pl = coop ? (won.has(p.id) ? 3 : 99) : p.team && TP[p.team] ? TP[p.team] : l.filter(x => x.place < p.place).length + 1; r.pts += 1 + (S.PTS[pl - 1] || 0); r.games++; if (won.has(p.id)) r.wins++; r.ok += p.ok; r.all += p.ok + p.bad + p.none; }
    if (res.ranked && res.mode.startsWith('duel.') && res.players.length === 2 && l.length === 2 && key(l[0].nick) !== key(l[1].nick)) { const [a, b] = l, x = row(s, a.nick), y = row(s, b.nick), sc = won.size !== 1 ? .5 : won.has(a.id) ? 1 : 0; [x.elo, y.elo] = S.elo(x.elo, y.elo, sc); x.eg++; y.eg++; }
    s.done.push(res.id); if (s.done.length > 500) s.done.shift(); s.log.push({ at: res.end || Date.now(), mode: res.mode, who: l.filter(p => won.has(p.id)).map(p => txt(p.nick, 24)).slice(0, 8), n: l.length }); if (s.log.length > 200) s.log.shift(); return true;
  };
  S.table = (s, by = 'pts') => { const v = r => by === 'elo' ? [r.eg ? 1 : 0, r.elo] : by === 'acc' ? [r.all >= 10 ? 1 : 0, r.all ? r.ok / r.all : 0] : [r.pts, r.wins]; const l = Object.entries(s.rows).map(([k, r]) => ({ k, ...r })).sort((a, b) => v(b)[0] - v(a)[0] || v(b)[1] - v(a)[1] || a.nick.localeCompare(b.nick, 'pl')); l.forEach((r, i) => { r.place = i && v(l[i - 1]).every((x, j) => x === v(r)[j]) ? l[i - 1].place : i + 1; }); return l; };
  S.rename = (s, k, nick) => { nick = txt(nick, 24); const r = s.rows[k], t = key(nick); if (!r || !t) return false; if (t === k) { r.nick = nick; return true; } const o = s.rows[t]; if (o) { for (const f of ['pts', 'games', 'wins', 'ok', 'all']) o[f] += r[f]; if (r.eg) o.elo = o.eg ? Math.round((o.elo * o.eg + r.elo * r.eg) / (o.eg + r.eg)) : r.elo; o.eg += r.eg; } else s.rows[t] = { ...r, nick }; delete s.rows[k]; return true; };
  S.remove = (s, k) => { delete s.rows[k]; };
  /* komórka zaczynająca się od znaku formuły dostaje apostrof, żeby arkusz jej nie wykonał */
  const cell = v => { v = String(v); if (/^[=+\-@\t]/.test(v) && Number.isNaN(Number(v))) v = "'" + v; return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  S.csv = (s, en) => '\ufeff' + [(en ? ['Place', 'Player', 'Points', 'Matches', 'Wins', 'Correct', 'Answers', 'Correct %', 'Elo', 'Ranked duels'] : ['Miejsce', 'Kto', 'Punkty', 'Mecze', 'Wygrane', 'Dobre', 'Odpowiedzi', 'Dobre %', 'Elo', 'Pojedynki rankingowe']), ...S.table(s).map(r => [r.place, r.nick, r.pts, r.games, r.wins, r.ok, r.all, r.all ? Math.round(100 * r.ok / r.all) : '', r.eg ? r.elo : '', r.eg])].map(r => r.map(cell).join(';')).join('\r\n');
  S.json = s => JSON.stringify({ app: KV.G.name, kind: 'season', ...s }, null, 1);
  S.clean = d => {
    if (!d || typeof d !== 'object' || !d.rows || typeof d.rows !== 'object') return null; const s = S.create(d.name); s.at = n0(d.at); for (const r of Object.values(d.rows).slice(0, 500)) { const nick = r && txt(r.nick, 24), k = nick && key(nick); if (!k || k === '__proto__') continue; s.rows[k] = { nick, pts: n0(r.pts), games: n0(r.games), wins: n0(r.wins), ok: n0(r.ok), all: Math.max(n0(r.all), n0(r.ok)), elo: n0(r.elo, 100, 4000), eg: n0(r.eg) }; if (!Number.isFinite(r.elo)) s.rows[k].elo = 1000; }
    s.log = (Array.isArray(d.log) ? d.log : []).slice(-200).filter(x => x && typeof x === 'object').map(x => ({ at: n0(x.at), mode: txt(x.mode, 40), who: (Array.isArray(x.who) ? x.who : []).slice(0, 8).map(w => txt(w, 24)), n: n0(x.n) })); s.done = (Array.isArray(d.done) ? d.done : []).filter(x => typeof x === 'string').slice(-500); return s;
  };
  S.parse = t => { let d; try { d = JSON.parse(t); } catch (e) { return null; } return d && d.app === KV.G.name && d.kind === 'season' ? S.clean(d) : null; };
})();
