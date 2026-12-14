const fs = require('node:fs');
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const entryName = fs.readdirSync(inDir).find((n: string) => n.endsWith('.in'));
const data = fs.readFileSync(inDir + '/' + entryName);
const total = data.length;
const scale27 = [1, 27, 729, 19683, 531441, 14348907, 387420489, 10460353203, 282429536481, 7625597484987, 205891132094649, 5559917313492231];
let capacity = 131072;
let mask = capacity - 1;
let shift = 15;
let growAt = (capacity * 7) / 10;
let keys = new Float64Array(capacity);
let hits = new Int32Array(capacity);
let placed = new Int32Array(capacity);
let distinct = 0;
const lengthy = new Map<string, number>();
const longMode = total > 2000000;
let cursor = 0;
while (cursor < total) {
  let byte = data[cursor];
  if (byte < 97 || byte > 122) {
    cursor++;
    continue;
  }
  const begin = cursor;
  let packed = 0;
  let span = 0;
  if (longMode) {
    while (cursor < total) {
      byte = data[cursor];
      if (byte < 97 || byte > 122) break;
      cursor++;
    }
    span = cursor - begin;
    if (span <= 11) {
      for (let j = begin; j < cursor; j++) packed = packed * 27 + (data[j] - 96);
    }
  } else {
    while (cursor < total) {
      byte = data[cursor];
      if (byte < 97 || byte > 122) break;
      if (span < 11) packed = packed * 27 + (byte - 96);
      span++;
      cursor++;
    }
  }
  if (span > 11) {
    const word = data.toString('latin1', begin, cursor);
    const seen = lengthy.get(word);
    lengthy.set(word, seen === undefined ? 1 : seen + 1);
    continue;
  }
  const key = packed * scale27[11 - span];
  let probe = Math.imul(packed | 0, 2654435761) >>> shift;
  for (;;) {
    const held = keys[probe];
    if (held === key) {
      hits[probe]++;
      break;
    }
    if (held === 0) {
      if (distinct >= growAt) {
        const oldKeys = keys;
        const oldHits = hits;
        const oldPlaced = placed;
        const oldDistinct = distinct;
        capacity *= 2;
        mask = capacity - 1;
        shift -= 1;
        growAt = (capacity * 7) / 10;
        keys = new Float64Array(capacity);
        hits = new Int32Array(capacity);
        placed = new Int32Array(capacity);
        distinct = 0;
        for (let s = 0; s < oldDistinct; s++) {
          const oldSlot = oldPlaced[s];
          const oldKey = oldKeys[oldSlot];
          let bare = oldKey;
          while (bare % 27 === 0) bare /= 27;
          let slot = Math.imul(bare | 0, 2654435761) >>> shift;
          while (keys[slot] !== 0) slot = (slot + 1) & mask;
          keys[slot] = oldKey;
          hits[slot] = oldHits[oldSlot];
          placed[distinct++] = slot;
        }
        probe = Math.imul(packed | 0, 2654435761) >>> shift;
        continue;
      }
      keys[probe] = key;
      hits[probe] = 1;
      placed[distinct++] = probe;
      break;
    }
    probe = (probe + 1) & mask;
  }
}
const leaders: Array<[number, number]> = [];
for (let s = 0; s < distinct; s++) {
  const slot = placed[s];
  const key = keys[slot];
  const count = hits[slot];
  if (leaders.length === 10) {
    const tail = leaders[9];
    if (count < tail[1] || (count === tail[1] && key > tail[0])) continue;
  }
  let rank = leaders.length;
  while (rank > 0) {
    const before = leaders[rank - 1];
    if (before[1] > count) break;
    if (before[1] === count && before[0] < key) break;
    rank--;
  }
  leaders.splice(rank, 0, [key, count]);
  if (leaders.length > 10) leaders.pop();
}
function spell(key: number): string {
  let rest = key;
  let word = '';
  for (let pos = 10; pos >= 0; pos--) {
    const digit = Math.floor(rest / scale27[pos]);
    if (digit === 0) break;
    word += String.fromCharCode(96 + digit);
    rest -= digit * scale27[pos];
  }
  return word;
}
const finalists: Array<[string, number]> = leaders.map((pair) => [spell(pair[0]), pair[1]] as [string, number]);
for (const pair of lengthy) {
  const word = pair[0];
  const count = pair[1];
  if (finalists.length === 10) {
    const tail = finalists[9];
    if (count < tail[1]) continue;
    if (count === tail[1] && word > tail[0]) continue;
  }
  let rank = finalists.length;
  while (rank > 0) {
    const before = finalists[rank - 1];
    if (before[1] > count) break;
    if (before[1] === count && before[0] < word) break;
    rank--;
  }
  finalists.splice(rank, 0, pair);
  if (finalists.length > 10) finalists.pop();
}
const answer = finalists.map((pair) => pair[0] + ' ' + pair[1] + '\n').join('');
fs.writeFileSync(outDir + '/' + entryName.slice(0, -3) + '.out', answer);
