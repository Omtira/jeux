// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-25
// La connexion entre téléphones (PeerJS), reprise du quiz avec un second canal. « ordres » livre tout,
// dans l'ordre. « etat » n'attend pas un message en retard : seul l'état le plus récent compte.
// Ce fichier transporte des messages et rien d'autre.
(function (root) {
  const PREFIX = 'voleurs-de-phare-', LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // sans voyelle : aucun mot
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
  const make = id => id ? new root.Peer(id, root.NET_SERVER) : new root.Peer(root.NET_SERVER); // NET_SERVER : un relais local, pour les essais
  const JAM = 60000; // octets en attente au-delà desquels on saute un état

  // on : open(code), message(id, msg), gone(id), error()
  function host(on) {
    let peer = null, closed = false, tries = 0; const links = new Map(); // id du téléphone -> { orders, state }
    function open() {
      const code = newCode(); let ready = false;
      peer = make(PREFIX + code);
      peer.on('open', () => { if (!closed && !ready) { ready = true; on.open(code); } });
      peer.on('connection', c => {
        const id = c.peer, fast = c.label === 'etat';
        c.on('open', () => { const l = links.get(id) || {}; l[fast ? 'state' : 'orders'] = c; links.set(id, l); });
        if (fast) return;
        c.on('data', m => { if (!closed && m && typeof m === 'object') on.message(id, m); });
        c.on('close', () => { const l = links.get(id); if (l && l.orders === c) { links.delete(id); if (!closed) on.gone(id); } });
      });
      peer.on('disconnected', () => { if (!closed) setTimeout(() => { if (!closed && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
      peer.on('error', e => {
        if (closed || ready) return; // une fois ouvert, les joueurs reliés restent reliés
        peer.destroy(); if (e.type === 'unavailable-id' && ++tries < 5) open(); else on.error();
      });
    }
    load().then(() => { if (!closed) open(); }, () => on.error());
    return {
      send(id, m) { const l = links.get(id), c = l && l.orders; if (c && c.open) c.send(m); },
      state(id, m) { const l = links.get(id); if (!l) return; const c = l.state && l.state.open ? l.state : l.orders; if (c && c.open && !(c.dataChannel && c.dataChannel.bufferedAmount > JAM)) c.send(m); },
      drop(id) { const l = links.get(id); links.delete(id); if (l) setTimeout(() => { if (l.orders) l.orders.close(); if (l.state) l.state.close(); }, 300); },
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
      peer = make();
      peer.on('open', () => {
        if (link || over) return;
        const hear = m => { if (!over && m && typeof m === 'object') on.message(m); };
        link = peer.connect(PREFIX + code, { label: 'ordres', serialization: 'json', reliable: true });
        link.on('open', () => { clearTimeout(limit); if (over) return; on.open(); peer.connect(PREFIX + code, { label: 'etat', serialization: 'json', reliable: false }).on('data', hear); });
        link.on('data', hear);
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
