/* Rules, solver and level generator. Shared by the game and the Node tests. */
(function (root) {
  'use strict';
  const CAP = 4;
  const top = t => t[t.length - 1];
  const run = t => { let n = 0; while (n < t.length && t[t.length - 1 - n] === top(t)) n++; return n; };
  const canPour = (s, a, b) => a !== b && s[a].length > 0 && s[b].length < CAP && (!s[b].length || top(s[b]) === top(s[a]));
  function pour(s, a, b) {
    if (!canPour(s, a, b)) return null;
    const next = s.map(t => t.slice());
    const n = Math.min(run(s[a]), CAP - s[b].length);
    for (let i = 0; i < n; i++) next[b].push(next[a].pop());
    return next;
  }
  const complete = t => t.length === CAP && run(t) === CAP;
  const solved = s => s.every(t => !t.length || complete(t));

  /* Depth-first search. Returns a list of [from, to], or null if none found within the limit. */
  function solve(start, limit = 200000) {
    const seen = new Set(), path = [];
    let nodes = 0;
    function dfs(s) {
      if (solved(s)) return true;
      const key = s.map(t => t.join('.')).sort().join('|');
      if (seen.has(key) || ++nodes > limit) return false;
      seen.add(key);
      const moves = [];
      s.forEach((t, a) => {
        if (!t.length || complete(t)) return;
        let usedEmpty = false;
        s.forEach((d, b) => {
          if (!canPour(s, a, b)) return;
          if (!d.length) {
            if (usedEmpty || run(t) === t.length) return;
            usedEmpty = true;
          }
          const whole = run(t) <= CAP - d.length;
          moves.push([a, b, (d.length ? 10 : 0) + (whole ? 5 : 0) + d.length]);
        });
      });
      moves.sort((x, y) => y[2] - x[2]);
      for (const [a, b] of moves) {
        path.push([a, b]);
        if (dfs(pour(s, a, b))) return true;
        path.pop();
      }
      return false;
    }
    return dfs(start) ? path : null;
  }

  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* Deterministic: the same seed always gives the same board. Only solver-verified boards are returned. */
  function generate(colors, seed) {
    for (let attempt = 0; attempt < 500; attempt++) {
      const r = rng(seed * 1009 + attempt);
      const bag = [];
      for (let c = 0; c < colors; c++) bag.push(c, c, c, c);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      const s = [];
      for (let c = 0; c < colors; c++) s.push(bag.slice(c * CAP, c * CAP + CAP));
      s.push([], []);
      if (s.some(complete)) continue;
      if (solve(s, 30000)) return s;
    }
    throw new Error('No solvable board for seed ' + seed);
  }

  const TOTAL = 150;
  const colorsFor = n => n <= 10 ? 3 : n <= 20 ? 4 : n <= 30 ? 5 : n <= 50 ? 6 : n <= 70 ? 7 : n <= 92 ? 8 : n <= 115 ? 9 : n <= 127 ? 10 : n <= 139 ? 11 : 12;
  const stageFor = n => n <= 30 ? 'Easy' : n <= 70 ? 'Medium' : n <= 115 ? 'Hard' : 'Expert';
  const level = n => generate(colorsFor(n), n * 7 + 3);

  const api = { CAP, TOTAL, run, canPour, pour, complete, solved, solve, generate, level, colorsFor, stageFor };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
