const assert = require('assert');
const L = require('../js/logic.js');

const s = [[0, 1, 1], [1], [2, 2, 2, 2], [], [0, 0, 0, 0]];
assert(L.canPour(s, 0, 1) && L.canPour(s, 0, 3));
assert(!L.canPour(s, 3, 0), 'empty source');
assert(!L.canPour(s, 0, 2), 'full destination');
assert(!L.canPour(s, 1, 1), 'same tube');
assert.deepStrictEqual(L.pour(s, 0, 1)[1], [1, 1, 1], 'pours the whole top run');
assert.deepStrictEqual(s[0], [0, 1, 1], 'original kept for undo');
assert.deepStrictEqual(L.pour([[1, 1, 1], [0, 1, 1]], 0, 1), [[1, 1], [0, 1, 1, 1]], 'partial pour');
assert(L.complete(s[2]) && !L.solved(s) && L.solved([s[2], []]));

const boards = new Set();
for (let n = 1; n <= L.TOTAL; n++) {
  let board = L.level(n);
  boards.add(JSON.stringify(board));
  const path = L.solve(board);
  assert(path, 'level ' + n + ' unsolved');
  for (const [a, b] of path) { board = L.pour(board, a, b); assert(board, 'illegal move'); }
  assert(L.solved(board));
}
assert.strictEqual(boards.size, L.TOTAL, 'duplicate levels');
console.log('All rule tests passed. 150 distinct levels, each solved by replaying legal moves.');
