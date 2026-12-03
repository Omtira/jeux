// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une vraie partie d'échecs sur un bel objet, contre un ordinateur dont le niveau se sent ?
// Date: 2026-12-03
// The rules of chess and the computer's three levels. 64 squares, sq = rank * 8 + file (a1 = 0, h8 = 63).
// A square holds 0 or a piece: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king; positive for the
// brass side (white, who moves first), negative for the ivory side (black). A move is one integer:
// from | to << 6 | promotion << 12 | flag << 15 (1 en passant, 2 castling, 3 a pawn's double step).
// A game: pos (the position), over, winner (1 | -1 | 0 for a draw), reason, seen (how many times each
// position occurred) and history ({m, from, to, promo, side, piece, cap, san}).
(function () {
  'use strict';
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const FLAG_EP = 1, FLAG_CASTLE = 2, FLAG_DOUBLE = 3;
  const mv = (from, to, promo = 0, flag = 0) => from | (to << 6) | (promo << 12) | (flag << 15);
  const mFrom = m => m & 63, mTo = m => (m >> 6) & 63, mPromo = m => (m >> 12) & 7, mFlag = m => (m >> 15) & 3;
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const LETTER = ['', '', 'C', 'F', 'T', 'D', 'R']; // French piece letters: Cavalier, Fou, Tour, Dame, Roi
  const NAME = ['', 'pion', 'cavalier', 'fou', 'tour', 'dame', 'roi'];
  const sqName = s => 'abcdefgh'[s & 7] + ((s >> 3) + 1);

  // Where a knight or a king lands from each square, and the eight rays (0-3 straight, 4-7 diagonal).
  const KN = [], KG = [], RAY = [];
  const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]; // [file step, rank step]
  const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  for (let s = 0; s < 64; s++) {
    const f = s & 7, r = s >> 3, on = (a, b) => f + a >= 0 && f + a < 8 && r + b >= 0 && r + b < 8;
    KN[s] = JUMPS.filter(([a, b]) => on(a, b)).map(([a, b]) => (r + b) * 8 + f + a);
    KG[s] = DIRS.filter(([a, b]) => on(a, b)).map(([a, b]) => (r + b) * 8 + f + a);
    RAY[s] = DIRS.map(([a, b]) => { const out = []; let ff = f + a, rr = r + b; while (ff >= 0 && ff < 8 && rr >= 0 && rr < 8) { out.push(rr * 8 + ff); ff += a; rr += b; } return out; });
  }
  // Castling rights: 1 brass short, 2 brass long, 4 ivory short, 8 ivory long; a king or rook that moves
  // or is taken loses them.
  const CMASK = new Array(64).fill(15);
  CMASK[0] = 15 & ~2; CMASK[7] = 15 & ~1; CMASK[4] = 15 & ~3; CMASK[56] = 15 & ~8; CMASK[63] = 15 & ~4; CMASK[60] = 15 & ~12;

  function fromFEN(fen) {
    const [pl, t, c, e, h, fu] = fen.split(' ');
    const b = new Int8Array(64), map = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };
    let r = 7, f = 0;
    for (const ch of pl) {
      if (ch === '/') { r--; f = 0; } else if (ch >= '1' && ch <= '8') f += Number(ch);
      else { const v = map[ch.toLowerCase()]; b[r * 8 + f] = ch === ch.toUpperCase() ? v : -v; f++; }
    }
    const pos = { b, turn: t === 'b' ? -1 : 1, castle: 0, ep: -1, half: Number(h || 0), full: Number(fu || 1), kings: [0, 0] };
    if (c && c !== '-') for (const ch of c) pos.castle |= { K: 1, Q: 2, k: 4, q: 8 }[ch];
    if (e && e !== '-') pos.ep = (e.charCodeAt(0) - 97) + (Number(e[1]) - 1) * 8;
    for (let s = 0; s < 64; s++) { if (b[s] === 6) pos.kings[0] = s; if (b[s] === -6) pos.kings[1] = s; }
    return pos;
  }
  const kIdx = side => (side > 0 ? 0 : 1);
  // Is square s attacked by the side `by` (1 or -1)?
  function attacked(b, s, by) {
    const f = s & 7;
    if (by > 0) { if (f > 0 && s >= 9 && b[s - 9] === 1) return true; if (f < 7 && s >= 7 && b[s - 7] === 1) return true; }
    else { if (f > 0 && s + 7 < 64 && b[s + 7] === -1) return true; if (f < 7 && s + 9 < 64 && b[s + 9] === -1) return true; }
    const n = by * 2, k = by * 6, rk = by * 4, bs = by * 3, q = by * 5;
    for (const t of KN[s]) if (b[t] === n) return true;
    for (const t of KG[s]) if (b[t] === k) return true;
    const rays = RAY[s];
    for (let d = 0; d < 8; d++) {
      const ray = rays[d], slider = d < 4 ? rk : bs;
      for (let i = 0; i < ray.length; i++) { const v = b[ray[i]]; if (v) { if (v === q || v === slider) return true; break; } }
    }
    return false;
  }
  const inCheck = (pos, side) => attacked(pos.b, pos.kings[kIdx(side)], -side);

  // Every move by the side to move that obeys how its piece moves (the king may still be left in check).
  function gen(pos, out, capsOnly) {
    const b = pos.b, t = pos.turn;
    for (let s = 0; s < 64; s++) {
      const v = b[s] * t; if (v <= 0) continue;
      if (v === 1) {
        const fw = s + 8 * t, f = s & 7, r = s >> 3;
        if (r === (t > 0 ? 6 : 1)) { // the next step promotes: queen first
          if (!b[fw]) for (let p = 5; p >= 2; p--) out.push(mv(s, fw, p));
          if (f > 0 && b[fw - 1] * t < 0) for (let p = 5; p >= 2; p--) out.push(mv(s, fw - 1, p));
          if (f < 7 && b[fw + 1] * t < 0) for (let p = 5; p >= 2; p--) out.push(mv(s, fw + 1, p));
          continue;
        }
        if (!capsOnly && !b[fw]) { out.push(mv(s, fw)); if (r === (t > 0 ? 1 : 6) && !b[fw + 8 * t]) out.push(mv(s, fw + 8 * t, 0, FLAG_DOUBLE)); }
        if (f > 0) { const c = fw - 1; if (b[c] * t < 0) out.push(mv(s, c)); else if (c === pos.ep) out.push(mv(s, c, 0, FLAG_EP)); }
        if (f < 7) { const c = fw + 1; if (b[c] * t < 0) out.push(mv(s, c)); else if (c === pos.ep) out.push(mv(s, c, 0, FLAG_EP)); }
      } else if (v === 2 || v === 6) {
        const list = (v === 2 ? KN : KG)[s];
        for (let i = 0; i < list.length; i++) { const x = list[i], w = b[x] * t; if (w < 0 || (!w && !capsOnly)) out.push(mv(s, x)); }
      } else {
        const d0 = v === 3 ? 4 : 0, d1 = v === 4 ? 4 : 8, rays = RAY[s];
        for (let d = d0; d < d1; d++) {
          const ray = rays[d];
          for (let i = 0; i < ray.length; i++) { const x = ray[i], w = b[x] * t; if (!w) { if (!capsOnly) out.push(mv(s, x)); } else { if (w < 0) out.push(mv(s, x)); break; } }
        }
      }
    }
    if (capsOnly) return out;
    // Castling: king and rook unmoved, the squares between empty, the king not in check and not
    // crossing or landing on an attacked square.
    const e = t > 0 ? 4 : 60, sh = t > 0 ? 1 : 4, lo = t > 0 ? 2 : 8;
    if ((pos.castle & sh) && b[e] === 6 * t && b[e + 3] === 4 * t && !b[e + 1] && !b[e + 2] && !attacked(b, e, -t) && !attacked(b, e + 1, -t) && !attacked(b, e + 2, -t)) out.push(mv(e, e + 2, 0, FLAG_CASTLE));
    if ((pos.castle & lo) && b[e] === 6 * t && b[e - 4] === 4 * t && !b[e - 1] && !b[e - 2] && !b[e - 3] && !attacked(b, e, -t) && !attacked(b, e - 1, -t) && !attacked(b, e - 2, -t)) out.push(mv(e, e - 2, 0, FLAG_CASTLE));
    return out;
  }
  function make(pos, m) {
    const b = pos.b, from = m & 63, to = (m >> 6) & 63, promo = (m >> 12) & 7, flag = (m >> 15) & 3, t = pos.turn, v = b[from];
    const u = { m, cap: b[to], capSq: to, castle: pos.castle, ep: pos.ep, half: pos.half };
    if (flag === FLAG_EP) { u.capSq = to - 8 * t; u.cap = b[u.capSq]; b[u.capSq] = 0; }
    b[to] = promo ? promo * t : v; b[from] = 0;
    if (flag === FLAG_CASTLE) { if (to === from + 2) { b[from + 1] = b[from + 3]; b[from + 3] = 0; } else { b[from - 1] = b[from - 4]; b[from - 4] = 0; } }
    if (v * t === 6) pos.kings[kIdx(t)] = to;
    pos.castle &= CMASK[from] & CMASK[to];
    pos.ep = flag === FLAG_DOUBLE ? from + 8 * t : -1;
    pos.half = (v * t === 1 || u.cap) ? 0 : pos.half + 1;
    if (t < 0) pos.full++;
    pos.turn = -t;
    return u;
  }
  function unmake(pos, u) {
    const b = pos.b, m = u.m, from = m & 63, to = (m >> 6) & 63, promo = (m >> 12) & 7, flag = (m >> 15) & 3, t = -pos.turn;
    pos.turn = t;
    const moved = promo ? t : b[to];
    b[from] = moved; b[to] = 0;
    if (u.cap) b[u.capSq] = u.cap;
    if (flag === FLAG_CASTLE) { if (to === from + 2) { b[from + 3] = b[from + 1]; b[from + 1] = 0; } else { b[from - 4] = b[from - 1]; b[from - 1] = 0; } }
    if (moved * t === 6) pos.kings[kIdx(t)] = from;
    pos.castle = u.castle; pos.ep = u.ep; pos.half = u.half; if (t < 0) pos.full--;
  }
  function legal(pos) {
    const out = [], t = pos.turn;
    for (const m of gen(pos, [], false)) { const u = make(pos, m); if (!attacked(pos.b, pos.kings[kIdx(t)], -t)) out.push(m); unmake(pos, u); }
    return out;
  }
  function perft(pos, depth) {
    if (depth === 0) return 1;
    let n = 0; const t = pos.turn;
    for (const m of gen(pos, [], false)) { const u = make(pos, m); if (!attacked(pos.b, pos.kings[kIdx(t)], -t)) n += perft(pos, depth - 1); unmake(pos, u); }
    return n;
  }
  // The position's key for repetition: pieces, side to move, castling rights, and the en passant square
  // only when a pawn could really take there.
  function posKey(pos) {
    let ep = -1;
    if (pos.ep >= 0) { const t = pos.turn, s = pos.ep - 8 * t, f = pos.ep & 7; if ((f > 0 && pos.b[s - 1] === t) || (f < 7 && pos.b[s + 1] === t)) ep = pos.ep; }
    return pos.b.join('') + pos.turn + pos.castle + ':' + ep;
  }
  // Neither side can mate: kings alone, a single minor piece, or bishops all on squares of one colour.
  function insufficient(b) {
    let minors = 0, bishops = [0, 0], knights = 0;
    for (let s = 0; s < 64; s++) {
      const v = Math.abs(b[s]);
      if (v === 1 || v === 4 || v === 5) return false;
      if (v === 2) { minors++; knights++; }
      if (v === 3) { minors++; bishops[((s >> 3) + (s & 7)) % 2]++; }
    }
    if (minors <= 1) return true;
    return knights === 0 && (bishops[0] === 0 || bishops[1] === 0);
  }

  // ---- The game --------------------------------------------------------------------------------
  function newGame(fen) {
    const pos = fromFEN(fen || START);
    const g = { pos, over: false, winner: 0, reason: '', seen: {}, history: [], startFen: fen || START };
    g.seen[posKey(pos)] = 1; return g;
  }
  const clonePos = p => ({ b: new Int8Array(p.b), turn: p.turn, castle: p.castle, ep: p.ep, half: p.half, full: p.full, kings: p.kings.slice() });
  const clone = g => ({ pos: clonePos(g.pos), over: g.over, winner: g.winner, reason: g.reason, seen: Object.assign({}, g.seen), history: g.history.slice(), startFen: g.startFen });
  const legalMoves = g => (g.over ? [] : legal(g.pos));
  // The squares the piece on `from` may go to, for the hints.
  const targets = (g, from) => [...new Set(legalMoves(g).filter(m => mFrom(m) === from).map(mTo))];
  // The legal moves from one square to another (four when a pawn promotes).
  const movesFor = (g, from, to) => legalMoves(g).filter(m => mFrom(m) === from && mTo(m) === to);
  // The move in French notation: C for the knight, F bishop, T rook, D queen, R king.
  function toSAN(pos, m, list) {
    const from = mFrom(m), to = mTo(m), flag = mFlag(m), p = Math.abs(pos.b[from]), cap = pos.b[to] || flag === FLAG_EP;
    if (flag === FLAG_CASTLE) return to > from ? 'O-O' : 'O-O-O';
    let s = '';
    if (p === 1) { if (cap) s = 'abcdefgh'[from & 7] + 'x'; s += sqName(to); if (mPromo(m)) s += '=' + LETTER[mPromo(m)]; return s; }
    s = LETTER[p];
    const rivals = list.filter(o => o !== m && mTo(o) === to && Math.abs(pos.b[mFrom(o)]) === p);
    if (rivals.length) {
      const sameFile = rivals.some(o => (mFrom(o) & 7) === (from & 7)), sameRank = rivals.some(o => (mFrom(o) >> 3) === (from >> 3));
      if (!sameFile) s += 'abcdefgh'[from & 7]; else if (!sameRank) s += (from >> 3) + 1; else s += sqName(from);
    }
    return s + (cap ? 'x' : '') + sqName(to);
  }
  // Plays a move (an integer, or {from, to, promo}); throws on a move the rules forbid.
  function play(g, want) {
    if (g.over) throw new Error('the game is over');
    const pos = g.pos, list = legal(pos);
    let m = typeof want === 'number' ? want : -1;
    if (typeof want !== 'number') m = list.find(o => mFrom(o) === want.from && mTo(o) === want.to && (!mPromo(o) || mPromo(o) === (want.promo || 5)));
    if (m === undefined || !list.includes(m)) throw new Error('illegal move');
    const t = pos.turn, piece = Math.abs(pos.b[mFrom(m)]);
    let san = toSAN(pos, m, list);
    const u = make(pos, m);
    const key = posKey(pos); g.seen[key] = (g.seen[key] || 0) + 1;
    const replies = legal(pos), check = inCheck(pos, pos.turn);
    if (!replies.length) { g.over = true; if (check) { g.winner = t; g.reason = 'mate'; } else { g.winner = 0; g.reason = 'stalemate'; } }
    else if (g.seen[key] >= 3) { g.over = true; g.reason = 'repeat'; }
    else if (pos.half >= 100) { g.over = true; g.reason = 'fifty'; }
    else if (insufficient(pos.b)) { g.over = true; g.reason = 'material'; }
    san += check ? (replies.length ? '+' : '#') : '';
    g.history.push({ m, from: mFrom(m), to: mTo(m), promo: mPromo(m), flag: mFlag(m), side: t, piece, cap: Math.abs(u.cap), san, check });
    return g.history[g.history.length - 1];
  }
  // Ends the game without a move: a resignation (the other side wins) or a draw agreed.
  function stop(g, reason, loser) { g.over = true; g.reason = reason; g.winner = reason === 'resign' || reason === 'time' ? -loser : 0; }

  // ---- What a position is worth (centipawns, for the side to move) ---------------------------------
  // Piece-square tables from the brass side, rank 8 first, as one reads a diagram.
  const T = {
    1: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    4: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    6: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
    7: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
  };
  const PW = [], PB = []; // [type][sq] for brass and for ivory (mirrored)
  for (let p = 1; p <= 7; p++) { PW[p] = new Int16Array(64); PB[p] = new Int16Array(64); for (let s = 0; s < 64; s++) { const r = s >> 3, f = s & 7; PW[p][s] = T[p][(7 - r) * 8 + f]; PB[p][s] = T[p][r * 8 + f]; } }
  const centreDist = s => Math.max(3 - (s >> 3), (s >> 3) - 4) + Math.max(3 - (s & 7), (s & 7) - 4);
  function evaluate(pos) {
    const b = pos.b; let mat = 0, pst = 0, npmW = 0, npmB = 0, bW = 0, bB = 0;
    for (let s = 0; s < 64; s++) {
      const v = b[s]; if (!v) continue;
      if (v > 0) { mat += VAL[v]; if (v !== 6) pst += PW[v][s]; if (v > 1 && v < 6) npmW += VAL[v]; if (v === 3) bW++; }
      else { const p = -v; mat -= VAL[p]; if (p !== 6) pst -= PB[p][s]; if (p > 1 && p < 6) npmB += VAL[p]; if (p === 3) bB++; }
    }
    // the king hides in the middle game and comes out in the ending
    const phase = Math.min(1, (npmW + npmB) / 6200), wk = pos.kings[0], bk = pos.kings[1];
    pst += Math.round(phase * (PW[6][wk] - PB[6][bk]) + (1 - phase) * (PW[7][wk] - PB[7][bk]));
    let score = mat + pst + (bW >= 2 ? 30 : 0) - (bB >= 2 ? 30 : 0);
    // the stronger side, with the other nearly bare, drives the lone king to the edge and closes in
    if (Math.abs(mat) >= 300 && Math.min(npmW, npmB) <= 330) {
      const win = mat > 0 ? 1 : -1, loserK = win > 0 ? bk : wk, d = Math.abs((wk >> 3) - (bk >> 3)) + Math.abs((wk & 7) - (bk & 7));
      score += win * (12 * centreDist(loserK) + 5 * (14 - d));
    }
    return score * pos.turn;
  }

  // ---- The computer -------------------------------------------------------------------------------
  const MATE = 100000, INF = 1e9;
  const S = { nodes: 0, limit: 0, stop: false, killers: new Int32Array(256), hist: new Int32Array(4096) };
  function order(pos, moves, ply, best) {
    const sc = new Array(moves.length), b = pos.b;
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i], to = (m >> 6) & 63, cap = b[to], fl = (m >> 15) & 3;
      if (m === best) sc[i] = 1e8;
      else if (cap || fl === FLAG_EP) sc[i] = 1e6 + 10 * VAL[Math.abs(cap) || 1] - VAL[Math.abs(b[m & 63])] / 10;
      else if ((m >> 12) & 7) sc[i] = 9e5 + ((m >> 12) & 7);
      else if (S.killers[ply * 2] === m) sc[i] = 8e5; else if (S.killers[ply * 2 + 1] === m) sc[i] = 7e5;
      else sc[i] = S.hist[m & 4095];
    }
    return sc;
  }
  function pick(moves, sc, i) { let bi = i; for (let j = i + 1; j < moves.length; j++) if (sc[j] > sc[bi]) bi = j; if (bi !== i) { let t = moves[i]; moves[i] = moves[bi]; moves[bi] = t; t = sc[i]; sc[i] = sc[bi]; sc[bi] = t; } return moves[i]; }
  // Only captures (and promotions), until the position is quiet.
  function quiesce(pos, alpha, beta, ply, qply) {
    S.nodes++;
    const stand = evaluate(pos);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (qply >= 8) return alpha;
    const t = pos.turn, moves = gen(pos, [], true), sc = order(pos, moves, ply, 0);
    for (let i = 0; i < moves.length; i++) {
      const m = pick(moves, sc, i), u = make(pos, m);
      if (attacked(pos.b, pos.kings[kIdx(t)], -t)) { unmake(pos, u); continue; }
      const v = -quiesce(pos, -beta, -alpha, ply + 1, qply + 1); unmake(pos, u);
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }
  function search(pos, depth, alpha, beta, ply) {
    const t = pos.turn, check = inCheck(pos, t);
    if (check && ply < 24) depth++; // a check is looked at one move deeper
    if (depth <= 0) return quiesce(pos, alpha, beta, ply, 0);
    if (++S.nodes > S.limit) { S.stop = true; return 0; }
    const moves = gen(pos, [], false), sc = order(pos, moves, ply, 0);
    let legalN = 0;
    for (let i = 0; i < moves.length; i++) {
      const m = pick(moves, sc, i), u = make(pos, m);
      if (attacked(pos.b, pos.kings[kIdx(t)], -t)) { unmake(pos, u); continue; }
      legalN++;
      const v = -search(pos, depth - 1, -beta, -alpha, ply + 1); unmake(pos, u);
      if (S.stop) return 0;
      if (v >= beta) {
        if (!pos.b[(m >> 6) & 63] && !((m >> 12) & 7)) { if (S.killers[ply * 2] !== m) { S.killers[ply * 2 + 1] = S.killers[ply * 2]; S.killers[ply * 2] = m; } S.hist[m & 4095] += depth * depth; }
        return beta;
      }
      if (v > alpha) alpha = v;
    }
    if (!legalN) return check ? -MATE + ply : 0;
    return alpha;
  }
  // The root: every legal move searched to `depth`; a move that brings back a position already seen
  // in the game counts as a draw. `noise` (centipawns) adds a little doubt; 0 plays the best move.
  function think(g, depth, limit, noise, rng, ordered) {
    const pos = clonePos(g.pos), moves = legal(pos);
    const scores = new Map();
    S.nodes = 0; S.limit = limit; S.stop = false;
    let alpha = -INF; const beta = INF, list = ordered || moves.slice().sort((a, b) => order(pos, [b], 0, 0)[0] - order(pos, [a], 0, 0)[0]);
    for (const m of list) {
      const u = make(pos, m);
      let v = g.seen[posKey(pos)] ? 0 : -search(pos, depth - 1, noise ? -INF : -beta, noise ? INF : -alpha, 1);
      unmake(pos, u);
      if (S.stop) break;
      scores.set(m, v);
      if (v > alpha) alpha = v;
    }
    return { scores, complete: !S.stop };
  }
  function best(scores, noise, rng) {
    let bm = -1, bv = -INF;
    for (const [m, v] of scores) { const w = v + (noise ? rng() * noise : 0); if (w > bv) { bv = w; bm = m; } }
    return { m: bm, v: bv };
  }
  // Débutant: almost at random, but it takes a piece that is offered (undefended, or worth more than
  // the piece taking it).
  function moveBeginner(g, rng) {
    const pos = g.pos, b = pos.b, t = pos.turn, moves = legal(pos);
    let bestM = -1, bestV = 0;
    for (const m of moves) {
      const cap = Math.abs(b[mTo(m)]) || (mFlag(m) === FLAG_EP ? 1 : 0); if (!cap) continue;
      const free = !attacked(b, mTo(m), -t), gain = free ? VAL[cap] : VAL[cap] - VAL[Math.abs(b[mFrom(m)])];
      if (gain > bestV) { bestV = gain; bestM = m; }
    }
    if (bestM >= 0) return bestM;
    return moves[Math.floor(rng() * moves.length)];
  }
  // Malin: two moves ahead (its own and the answer), then every capture until things are quiet.
  const MALIN_DEPTH = 2, MALIN_NOISE = 20;
  function moveClever(g, rng) { return best(think(g, MALIN_DEPTH, 1e9, MALIN_NOISE, rng).scores, MALIN_NOISE, rng).m; }
  // Expert: deeper and deeper (iterative deepening) until its budget of positions is spent; each pass
  // starts with the best move of the one before. No opening book.
  const EXPERT_NODES = 300000, EXPERT_MAX = 8;
  function moveExpert(g, rng) {
    let chosen = -1, ordered = null; S.killers.fill(0); S.hist.fill(0);
    for (let d = 1; d <= EXPERT_MAX; d++) {
      const r = think(g, d, EXPERT_NODES, 0, rng, ordered);
      if (r.scores.size) {
        const bm = best(r.scores, 0, rng);
        if (r.complete || (chosen < 0) || r.scores.get(bm.m) > (r.scores.get(chosen) ?? -INF)) chosen = bm.m;
        if (bm.v >= MATE - 100) break;
      }
      if (!r.complete) break;
      ordered = [...r.scores.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]);
      const all = legal(g.pos); for (const m of all) if (!ordered.includes(m)) ordered.push(m);
    }
    return chosen;
  }
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  const decide = (g, level, rng) => MOVERS[level](g, rng);

  const api = { VAL, LEVELS, LETTER, NAME, START, FLAG_EP, FLAG_CASTLE, FLAG_DOUBLE, mv, mFrom, mTo, mPromo, mFlag, sqName, fromFEN, newGame, clone, clonePos, legal, legalMoves, targets, movesFor, play, stop, perft, attacked, inCheck, insufficient, evaluate, posKey, decide, MOVERS, gen, make, unmake, MALIN_DEPTH, EXPERT_NODES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.CHESS = api;
})();
