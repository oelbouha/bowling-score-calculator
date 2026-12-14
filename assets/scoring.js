// Pure bowling scoring engine. A game is a flat array of rolls (pins per ball, 0-10).
// No DOM access here, so the same module is unit-tested with `npm test`.

export const EXAMPLE_167 = [10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1];

// Split rolls into 10 frames. Throws on any illegal sequence.
export function parseFrames(rolls) {
  if (!Array.isArray(rolls)) throw new Error('Rolls must be a list of pin counts.');
  for (const r of rolls) {
    if (!Number.isInteger(r) || r < 0 || r > 10) throw new Error('Each ball must knock down 0 to 10 pins.');
  }
  const frames = [];
  let i = 0;
  for (let f = 0; f < 9; f++) {
    if (i >= rolls.length) { frames.push([]); continue; }
    const a = rolls[i];
    if (a === 10) { frames.push([10]); i += 1; continue; }
    if (i + 1 >= rolls.length) { frames.push([a]); i += 1; continue; }
    const b = rolls[i + 1];
    if (a + b > 10) throw new Error('Frame ' + (f + 1) + ' is illegal: ' + a + ' then ' + b + ' knocks down more than 10 pins.');
    frames.push([a, b]); i += 2;
  }
  const tenth = rolls.slice(i);
  if (tenth.length > 3) throw new Error('The 10th frame has at most three balls.');
  if (tenth.length >= 2) {
    const a = tenth[0], b = tenth[1];
    if (a < 10 && a + b > 10) throw new Error('The 10th frame is illegal: ' + a + ' then ' + b + ' knocks down more than 10 pins.');
    if (a < 10 && a + b < 10 && tenth.length === 3) throw new Error('An open 10th frame gets only two balls. A third ball needs a strike or a spare.');
    if (a === 10 && b < 10 && tenth.length === 3 && b + tenth[2] > 10) {
      throw new Error('The 10th frame is illegal: after a strike and ' + b + ', only ' + (10 - b) + ' pins are standing for the third ball.');
    }
  }
  frames.push(tenth);
  return frames;
}

export function isComplete(rolls) {
  const frames = parseFrames(rolls);
  for (let f = 0; f < 9; f++) {
    const fr = frames[f];
    if (fr.length === 0) return false;
    if (fr[0] !== 10 && fr.length < 2) return false;
  }
  const t = frames[9];
  if (t.length < 2) return false;
  if (t[0] === 10 || t[0] + t[1] === 10) return t.length === 3;
  return t.length === 2;
}

// Maximum pins that may legally fall on the next ball, or null when the game is over.
export function legalMax(rolls) {
  const frames = parseFrames(rolls);
  for (let f = 0; f < 9; f++) {
    const fr = frames[f];
    if (fr.length === 0) return 10;
    if (fr[0] !== 10 && fr.length === 1) return 10 - fr[0];
  }
  const t = frames[9];
  if (t.length === 0) return 10;
  if (t.length === 1) return t[0] === 10 ? 10 : 10 - t[0];
  if (t.length === 2) {
    const a = t[0], b = t[1];
    if (a === 10) return b === 10 ? 10 : 10 - b;
    if (a + b === 10) return 10;
    return null;
  }
  return null;
}

// Index of the frame the next ball belongs to (0-9).
export function currentFrame(rolls) {
  const frames = parseFrames(rolls);
  for (let f = 0; f < 9; f++) {
    const fr = frames[f];
    if (fr.length === 0) return f;
    if (fr[0] !== 10 && fr.length === 1) return f;
  }
  return 9;
}

// Cumulative totals. A frame total stays null (blank) until every bonus ball is known.
export function cumulativeTotals(rolls) {
  parseFrames(rolls);
  const totals = [];
  let running = 0;
  let i = 0;
  let pending = false;
  for (let f = 0; f < 9; f++) {
    if (pending || i >= rolls.length) { totals.push(null); pending = true; continue; }
    const a = rolls[i];
    if (a === 10) {
      if (i + 2 >= rolls.length) { totals.push(null); pending = true; i += 1; continue; }
      running += 10 + rolls[i + 1] + rolls[i + 2]; i += 1;
    } else if (i + 1 >= rolls.length) {
      totals.push(null); pending = true; i += 1; continue;
    } else if (a + rolls[i + 1] === 10) {
      if (i + 2 >= rolls.length) { totals.push(null); pending = true; i += 2; continue; }
      running += 10 + rolls[i + 2]; i += 2;
    } else {
      running += a + rolls[i + 1]; i += 2;
    }
    totals.push(running);
  }
  if (!pending && isComplete(rolls)) {
    const t = parseFrames(rolls)[9];
    running += t.reduce((s, r) => s + r, 0);
    totals.push(running);
  } else {
    totals.push(null);
  }
  return totals;
}

export function finalScore(rolls) {
  if (!isComplete(rolls)) return null;
  return cumulativeTotals(rolls)[9];
}

function ballMark(v) { return v === 10 ? 'X' : v === 0 ? '-' : String(v); }

// Display notation per frame, e.g. ['X', '7/', '9-', ..., 'X81'].
export function frameNotation(rolls) {
  const frames = parseFrames(rolls);
  return frames.map((fr, f) => {
    if (fr.length === 0) return '';
    if (f < 9) {
      if (fr[0] === 10) return 'X';
      if (fr.length === 1) return ballMark(fr[0]);
      return ballMark(fr[0]) + (fr[0] + fr[1] === 10 ? '/' : ballMark(fr[1]));
    }
    const a = fr[0], b = fr[1], c = fr[2];
    let out = ballMark(a);
    if (fr.length >= 2) out += (a < 10 && a + b === 10) ? '/' : ballMark(b);
    if (fr.length === 3) out += (a === 10 && b < 10 && b + c === 10 && c > 0) ? '/' : ballMark(c);
    return out;
  });
}

// Parse pasted notation: spaced ('X 7/ 9- ... X81') or compact ('X7/9-...X81').
// Partial games are allowed. Throws with a readable message on illegal input.
export function parseNotation(text) {
  const s = String(text || '').toUpperCase().replace(/[\s,|]+/g, '');
  if (!s) throw new Error('Paste a game first, for example: X 7/ 9- X -8 8/ -6 X X X81');
  const rolls = [];
  let p = 0;
  const readBall = (standing) => {
    const ch = s[p];
    if (ch === undefined) return null;
    p += 1;
    if (ch === 'X') return 10;
    if (ch === '/') {
      if (standing === null) throw new Error('A spare mark (/) needs a first ball before it.');
      return standing;
    }
    if (ch === '-' || ch === 'F') return 0;
    if (ch >= '0' && ch <= '9') return Number(ch);
    throw new Error('I do not understand the character "' + ch + '". Use X, /, -, F and digits 0-9.');
  };
  for (let f = 0; f < 9 && p < s.length; f++) {
    const a = readBall(null);
    rolls.push(a);
    if (a === 10) continue;
    if (p >= s.length) break;
    const b = readBall(10 - a);
    rolls.push(b);
  }
  if (p < s.length) {
    const a = readBall(null); rolls.push(a);
    if (p < s.length) {
      const b = readBall(a === 10 ? null : 10 - a); rolls.push(b);
      if (p < s.length) {
        const standing = (a === 10 && b < 10) ? 10 - b : null;
        const c = readBall(standing); rolls.push(c);
      }
    }
  }
  if (p < s.length) throw new Error('That is more than a full game of bowling. Check the extra characters at the end.');
  parseFrames(rolls);
  return rolls;
}

function completeWith(rolls, pick) {
  const out = rolls.slice();
  let guard = 0;
  while (!isComplete(out) && guard < 30) {
    const max = legalMax(out);
    if (max === null) break;
    out.push(pick(max));
    guard += 1;
  }
  return out;
}

// Lowest and highest final scores still reachable from this position.
export function minMax(rolls) {
  parseFrames(rolls);
  const min = finalScore(completeWith(rolls, () => 0));
  const max = finalScore(completeWith(rolls, (m) => m));
  return { min, max };
}

export function targetStatus(rolls, target) {
  const mm = minMax(rolls);
  const done = isComplete(rolls);
  return {
    target, min: mm.min, max: mm.max, done,
    final: done ? finalScore(rolls) : null,
    reachable: mm.max >= target,
    secured: mm.min >= target,
    shortBy: Math.max(0, target - mm.max)
  };
}

// League handicap: percentage of the difference between basis and average, truncated.
export function handicap(average, basis, percent) {
  const avg = Number(average);
  const bas = basis === undefined ? 220 : Number(basis);
  const pct = percent === undefined ? 90 : Number(percent);
  if (![avg, bas, pct].every(Number.isFinite)) return null;
  if (avg >= bas) return 0;
  return Math.floor((bas - avg) * pct / 100);
}

export function bowlingAverage(totalPins, games) {
  const pins = Number(totalPins), g = Number(games);
  if (!Number.isFinite(pins) || !Number.isFinite(g) || g <= 0) return null;
  return pins / g;
}
