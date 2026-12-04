import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHydrationGaugeRatio,
  calculateBmi,
  calculateSleepWindowHours,
  computeProfileCompleteness,
} from './healthMetrics';

test('calculateBmi calcula IMC corretamente ou retorna null quando faltam medidas', () => {
  assert.equal(calculateBmi(70, 175), 22.9);
  assert.equal(calculateBmi(undefined, 175), null);
  assert.equal(calculateBmi(70, 0), null);
});

test('calculateSleepWindowHours lida com virada da meia-noite corretamente', () => {
  assert.equal(calculateSleepWindowHours('07:00', '23:00'), 8);
  assert.equal(calculateSleepWindowHours('06:30', '23:00'), 7.5);
  assert.equal(calculateSleepWindowHours('14:00', '13:00'), 1);
  assert.equal(calculateSleepWindowHours(undefined, '23:00'), null);
});

test('computeProfileCompleteness contabiliza apenas campos realmente preenchidos', () => {
  const partial = computeProfileCompleteness({
    nickname: 'Ana',
    age: undefined,
    heightCm: 168,
    currentWeightKg: undefined,
    goals: ['melhora_sono'],
  });
  assert.deepEqual(partial, { completed: 3, total: 5, percent: 60 });
});

test('buildHydrationGaugeRatio limita proporção entre 0 e 1', () => {
  assert.equal(buildHydrationGaugeRatio(0, 2000), 0);
  assert.equal(buildHydrationGaugeRatio(1000, 2000), 0.5);
  assert.equal(buildHydrationGaugeRatio(3000, 2000), 1);
});
