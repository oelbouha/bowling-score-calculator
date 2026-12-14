import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EXAMPLE_167, parseNotation, finalScore, cumulativeTotals,
  legalMax, minMax, targetStatus, handicap, bowlingAverage
} from '../assets/scoring.js';

const score = (notation) => finalScore(parseNotation(notation));

test('perfect game is 300', () => {
  assert.equal(score('X X X X X X X X X XXX'), 300);
});

test('eleven strikes then 9 is 299', () => {
  assert.equal(score('X X X X X X X X X XX9'), 299);
});

test('Dutch 200', () => {
  assert.equal(score('9/ X 9/ X 9/ X 9/ X 9/ X9/'), 200);
});

test('all 9-spares is 190', () => {
  assert.equal(score('9/ 9/ 9/ 9/ 9/ 9/ 9/ 9/ 9/ 9/9'), 190);
});

test('all 5-spares is 150', () => {
  assert.equal(score('5/ 5/ 5/ 5/ 5/ 5/ 5/ 5/ 5/ 5/5'), 150);
});

test('prefilled example is 167 with known running totals', () => {
  assert.equal(finalScore(EXAMPLE_167), 167);
  assert.deepEqual(cumulativeTotals(EXAMPLE_167), [20, 39, 48, 66, 74, 84, 90, 120, 148, 167]);
  assert.equal(score('X 7/ 9- X -8 8/ -6 X X X81'), 167);
  assert.equal(score('X7/9-X-88/-6XXX81'), 167);
});

test('gutter game is 0 and open frames add up', () => {
  assert.equal(score('-- -- -- -- -- -- -- -- -- --'), 0);
  assert.equal(score('9- 9- 9- 9- 9- 9- 9- 9- 9- 9-'), 90);
});

test('totals stay blank while bonus balls are pending', () => {
  assert.deepEqual(cumulativeTotals(parseNotation('X')), [null, null, null, null, null, null, null, null, null, null]);
  assert.equal(cumulativeTotals(parseNotation('X 7'))[0], null);
  assert.equal(cumulativeTotals(parseNotation('X 7/'))[0], 20);
  assert.equal(cumulativeTotals(parseNotation('7/'))[0], null);
  assert.equal(cumulativeTotals(parseNotation('7/ 9'))[0], 19);
  assert.equal(cumulativeTotals(parseNotation('X X X'))[0], 30);
  assert.equal(cumulativeTotals(parseNotation('X X X'))[1], null);
});

test('only legal throws are allowed, including the 10th frame', () => {
  assert.equal(legalMax(parseNotation('7')), 3);
  assert.equal(legalMax(parseNotation('X X X X X X X X X X7')), 3);
  assert.equal(legalMax(parseNotation('X X X X X X X X X 7')), 3);
  assert.equal(legalMax(parseNotation('X X X X X X X X X 7/')), 10);
  assert.equal(legalMax(parseNotation('X X X X X X X X X XXX')), null);
  assert.throws(() => parseNotation('74'), /illegal/);
  assert.throws(() => parseNotation('X X X X X X X X X X74'), /only 3 pins/);
  assert.throws(() => parseNotation('X X X X X X X X X 72 5'), /only two balls/);
  assert.throws(() => parseNotation('X X X X X X X X X XXXX'), /more than a full game/);
});

test('min and max projections', () => {
  assert.deepEqual(minMax([]), { min: 0, max: 300 });
  assert.deepEqual(minMax(parseNotation('X')), { min: 10, max: 300 });
  assert.deepEqual(minMax(parseNotation('9-')), { min: 9, max: 279 });
  assert.deepEqual(minMax(EXAMPLE_167), { min: 167, max: 167 });
});

test('target 200 tracking', () => {
  assert.equal(targetStatus([], 200).reachable, true);
  assert.equal(targetStatus(parseNotation('-- -- -- -- --'), 200).reachable, false);
  assert.equal(targetStatus(parseNotation('X X X X X X'), 200).secured, false);
  assert.equal(targetStatus(EXAMPLE_167, 200).shortBy, 33);
});

test('handicap: 90% of 220 for a 180 average is 36', () => {
  assert.equal(handicap(180, 220, 90), 36);
  assert.equal(handicap(220, 220, 90), 0);
  assert.equal(handicap(230, 220, 90), 0);
  assert.equal(handicap(150, 200, 80), 40);
  assert.equal(handicap(171, 220, 90), 44);
});

test('average from pins and games', () => {
  assert.equal(bowlingAverage(540, 3), 180);
  assert.equal(bowlingAverage(100, 0), null);
});
