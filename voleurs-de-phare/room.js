// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-25
// Le salon : qui est là, qui joue qui, et l'envoi de l'état. L'hôte calcule la partie, les autres la dessinent.
window.ROOM = (function () {
  const T = window.T_, { ROLES } = SIM, MOST = 4, BEAT = 2, SILENCE = 9, DEAF = 4.5; // DEAF : un ami sans nouvelles de l'hôte rappelle, s
  let room = null, ui = null, lock = null; // ui : ce que le jeu fournit (scènes, partie, sons)
  const tidy = (s, i) => String(s || '').replace(/[^\p{L}\p{M}\p{N} '-]/gu, '').trim().slice(0, 12) || 'Joueur ' + i;
  const link = () => location.protocol.startsWith('http') && room && room.code ? location.origin + location.pathname + '?salon=' + room.code : '';
  async function stayAwake() { try { if (document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen'); } catch (e) {} }
  const freeRole = () => ROLES.find(r => !room.members.some(m => m.role === r && !m.away)) || ROLES[0];
  const list = () => room.members.map(m => ({ name: m.name, role: m.role, away: !!m.away, again: !!m.again }));

  function open(name, role) {
    room = { role: 'host', code: '', beat: 0, sendT: 0, match: 0, playing: false, away: false, members: [{ id: null, name: tidy(name, 1), role: role || ROLES[0], away: false, seat: null }] };
    const mine = room;
    room.link = NET.host({
      open(code) { if (room === mine) { room.code = code; ui.go('lobby'); stayAwake(); } },
      message(id, m) { if (room === mine) hear(id, m); },
      gone(id) { if (room === mine) part(id); },
      error() { if (room === mine) lost(T.openFailed); },
    });
  }
  function hear(id, m) { // rien de ce qui arrive n'est cru sur parole
    let p = room.members.find(x => x.id === id);
    if (m.k === 'hello') {
      const token = String(m.token || '').slice(0, 40); if (!token) return;
      if (!p) {
        p = room.members.find(x => x.token === token);
        if (p) { if (p.id && p.id !== id) room.link.drop(p.id); }
        else {
          if (room.members.length >= MOST) { room.link.send(id, { k: 'full' }); room.link.drop(id); return; }
          p = { token, seat: null, role: '' }; p.role = freeRole(); room.members.push(p);
        }
      }
      p.id = id; p.name = p.name || tidy(m.name, room.members.length); p.away = false; p.quiet = 0;
      if (room.playing && p.seat !== null) { ui.match().setAway(p.seat, false); room.link.send(id, startMsg(p.seat)); }
      tell(); return;
    }
    if (!p) return;
    p.quiet = 0;
    if (m.k === 'o' && room.playing && p.seat !== null && m.o && typeof m.o === 'object') ui.match().order(p.seat, m.o);
    if (m.k === 'ping' && Number.isFinite(m.t)) room.link.send(id, { k: 'pong', t: m.t });
    if (m.k === 'role') setRole(p, m.role);
    if (m.k === 'again') { p.again = true; tell(); }
    if (m.k === 'bye') { room.link.drop(id); part(id); }
  }
  function setRole(p, role) { if (room.playing || !ROLES.includes(role) || room.members.some(x => x !== p && x.role === role)) return; p.role = role; tell(); }
  function part(id) { // sa place l'attend pendant la partie, sinon elle se libère
    const p = room.members.find(x => x.id === id); if (!p) return;
    p.id = null; p.away = true;
    if (room.playing && p.seat !== null) ui.match().setAway(p.seat, true); else room.members = room.members.filter(x => x !== p);
    tell();
  }
  const startMsg = seat => ({ k: 'start', match: room.match, you: seat, players: room.seats });
  function tell() { room.members.forEach((m, i) => { if (m.id) room.link.send(m.id, { k: 'lobby', players: list(), you: i, playing: room.playing, seated: m.seat !== null }); }); }
  function start() { // l'hôte lance, ou relance
    room.members = room.members.filter(m => !m.away); if (room.members.length < 2) { toLobby(); return false; }
    room.members.forEach((m, i) => { m.seat = i; m.again = false; });
    room.seats = room.members.map(m => ({ name: m.name, role: m.role })); room.match++; room.playing = true;
    ui.begin(room.seats, 0, crypto.getRandomValues(new Uint32Array(1))[0] >>> 1);
    room.members.forEach((m, i) => { if (m.id) room.link.send(m.id, startMsg(i)); }); tell(); return true;
  }
  function toLobby() { room.playing = false; room.members = room.members.filter(m => !m.away); room.members.forEach(m => { m.seat = null; m.again = false; }); ui.go('lobby'); tell(); }
  function sendState(hold) {
    const s = ui.match().pack(); ui.note(s);
    for (const m of room.members) if (m.id && m.seat !== null) room.link.state(m.id, { k: 's', m: room.match, z: hold, s });
  }

  function enter(code, name) {
    code = NET.cleanCode(code); if (!NET.isCode(code)) { ui.fail(T.four); return; }
    let token = ''; try { token = sessionStorage.getItem('voleurs-token') || ''; } catch (e) {}
    if (!token) { token = NET.token(); try { sessionStorage.setItem('voleurs-token', token); } catch (e) {} }
    room = { role: 'guest', code, token, name, members: [], you: -1, beat: 0, quiet: 0, match: -1, known: false, lostFor: 0, retry: 0 }; dial();
  }
  function dial() {
    const mine = room; room.dialling = true; room.up = false;
    room.link = NET.join(room.code, {
      open() { if (room !== mine) return; room.dialling = false; room.up = true; room.quiet = 0; room.link.send({ k: 'hello', token: room.token, name: room.name }); stayAwake(); },
      message(m) { if (room === mine) receive(m); },
      gone() { if (room === mine) { room.dialling = false; room.up = false; room.retry = 1; } },
      error(why) { if (room !== mine) return; room.dialling = false; room.up = false; room.retry = 3; if (!room.known) lost(why === 'code' ? T.noRoom(room.code) : T.noNetwork); },
    });
  }
  function receive(m) {
    room.quiet = 0; room.lostFor = 0;
    if (m.k === 'pong') { room.ms = Math.max(0, Math.round(performance.now()) - m.t); return; }
    if (m.k === 'full') return lost(T.full);
    if (m.k === 'bye') return lost(T.closed);
    if (m.k === 'lobby' && Array.isArray(m.players)) {
      room.known = true; room.members = m.players; room.you = m.you; room.playing = m.playing;
      if (!m.playing || !m.seated) { if (ui.scene() !== 'lobby' && !(ui.scene() === 'results' && m.playing)) ui.go('lobby'); }
    }
    if (m.k === 'start') { if (m.match !== room.match || ui.scene() === 'lobby') { room.match = m.match; room.playing = true; ui.begin(m.players, m.you, null); } }
    if (m.k === 's' && m.m === room.match && m.s) { room.hold = m.z; ui.arrive(m.s); }
  }
  function beat(dt) { // à chaque pas, quel que soit l'écran
    if (!room) return;
    room.beat += dt;
    if (room.role === 'host') {
      for (const m of room.members.slice()) if (m.id) { m.quiet = (m.quiet || 0) + dt; if (m.quiet > SILENCE) { const id = m.id; room.link.drop(id); part(id); } }
      if (room.playing && (room.sendT += dt) >= 1 / CONFIG.send_rate.value) { room.sendT = 0; sendState(ui.held() ? 1 : 0); }
      if (room.beat >= BEAT) { room.beat = 0; tell(); }
    } else {
      if (room.beat >= BEAT) { room.beat = 0; if (room.up) room.link.send({ k: 'ping', t: Math.round(performance.now()) }); }
      if (!room.known) return;
      room.quiet += dt; if (room.quiet > 4) room.lostFor += dt;
      if (room.lostFor > 90) return lost(T.lostRoom);
      if (room.up && room.quiet > DEAF && room.hold !== 2) { room.link.close(); room.up = false; room.retry = 0; }
      if (!room.up && !room.dialling && (room.retry -= dt) <= 0) dial();
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (!room) return; if (document.visibilityState === 'visible') { stayAwake(); return; }
    if (room.role === 'host' && room.playing) sendState(2); // l'hôte s'absente : les autres savent pourquoi tout s'arrête
  });
  function shut() {
    if (room) { if (room.role === 'host') room.members.forEach(m => m.id && room.link.send(m.id, { k: 'bye' })); else if (room.link) room.link.send({ k: 'bye' }); room.link.close(); }
    room = null; if (lock) { lock.release().catch(() => {}); lock = null; }
  }
  function lost(why) { shut(); ui.fail(why); }
  function share(done) { // appelé par un vrai toucher : le partage du téléphone l'exige
    const url = link(), words = T.invite(room.code);
    if (navigator.share && url) { navigator.share({ title: T.title, text: words, url }).catch(() => {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url || room.code).then(() => done(T.copied), () => done(T.cantCopy)); else done(T.cantCopy);
  }
  return {
    set ui(u) { ui = u; }, get now() { return room; }, open, enter, start, toLobby, beat, shut, share, link,
    pickRole(r) { if (room.role === 'host') setRole(room.members[0], r); else room.link.send({ k: 'role', role: r }); },
    order(o) { if (room.up) room.link.send({ k: 'o', o }); }, again() { room.link.send({ k: 'again' }); },
  };
})();
