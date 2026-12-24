// PROTOTYPE - NOT FOR PRODUCTION
// Question: Le suspense entre la réponse et la révélation donne-t-il envie de refaire une partie ?
// Date: 2026-12-24
// La connexion entre téléphones (PeerJS). Un téléphone ouvre un salon, les autres le rejoignent par
// son code. Ce fichier transporte des messages et rien d'autre : le jeu décide de ce qu'ils veulent dire.
(function (root) {
  const PREFIX = 'le-grand-direct-', LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // sans voyelle : aucun mot
  let library = null;
  function load() { // la bibliothèque n'est chargée que pour jouer en ligne
    if (!library) library = new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js';
      s.onload = ok; s.onerror = () => { library = null; no(new Error('load')); }; document.head.append(s);
    });
    return library;
  }
  const random = n => [...crypto.getRandomValues(new Uint8Array(n))];
  const newCode = () => random(4).map(b => LETTERS[b % LETTERS.length]).join('');
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  const isCode = s => s.length === 4 && [...s].every(c => LETTERS.includes(c));

  // on : open(code), message(id, msg), gone(id), error()
  function host(on) {
    let peer = null, closed = false, tries = 0; const links = new Map();
    function open() {
      const code = newCode(); let ready = false;
      peer = new root.Peer(PREFIX + code);
      peer.on('open', () => { if (!closed && !ready) { ready = true; on.open(code); } });
      peer.on('connection', c => {
        const id = c.connectionId;
        c.on('open', () => links.set(id, c));
        c.on('data', m => { if (!closed && m && typeof m === 'object') { links.set(id, c); on.message(id, m); } });
        c.on('close', () => { if (links.delete(id) && !closed) on.gone(id); });
      });
      peer.on('disconnected', () => { if (!closed) setTimeout(() => { if (!closed && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
      peer.on('error', e => {
        if (closed || ready) return; // une fois ouvert, les joueurs reliés restent reliés
        peer.destroy(); if (e.type === 'unavailable-id' && ++tries < 5) open(); else on.error();
      });
    }
    load().then(() => { if (!closed) open(); }, () => on.error());
    return {
      send(id, m) { const c = links.get(id); if (c && c.open) c.send(m); },
      drop(id) { const c = links.get(id); links.delete(id); if (c) setTimeout(() => c.close(), 300); },
      close() { closed = true; if (peer) setTimeout(() => peer.destroy(), 300); }, // le dernier message a le temps de partir
    };
  }

  // on : open(), message(msg), gone(), error('code' | 'network')
  function join(code, on) {
    let peer = null, link = null, over = false;
    const fail = why => { if (over) return; over = true; clearTimeout(limit); if (peer) peer.destroy(); on.error(why); };
    const limit = setTimeout(() => fail('network'), 15000);
    load().then(() => {
      if (over) return;
      peer = new root.Peer();
      peer.on('open', () => {
        if (link || over) return;
        link = peer.connect(PREFIX + code, { serialization: 'json', reliable: true });
        link.on('open', () => { clearTimeout(limit); if (!over) on.open(); });
        link.on('data', m => { if (!over && m && typeof m === 'object') on.message(m); });
        link.on('close', () => { if (!over) { over = true; peer.destroy(); on.gone(); } });
      });
      peer.on('error', e => { if (e.type === 'peer-unavailable') fail('code'); else if (!link || !link.open) fail('network'); });
    }, () => fail('network'));
    return {
      send(m) { if (link && link.open) link.send(m); },
      close() { over = true; clearTimeout(limit); if (peer) setTimeout(() => peer.destroy(), 300); },
    };
  }
  root.NET = { host, join, cleanCode, isCode, token: () => random(12).map(b => b.toString(16).padStart(2, '0')).join('') };
})(window);
