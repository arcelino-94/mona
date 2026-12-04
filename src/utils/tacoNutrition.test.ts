import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeDeterministicMealDraft,
  findTacoFood,
  parseMealTextToRawItems,
  recalculateSmartMealDraft,
} from './tacoNutrition';

test('tacoNutrition identifica alimentos brasileiros e calcula kcal e macros determinísticos', () => {
  const ovo = findTacoFood('dois ovos cozidos');
  assert.ok(ovo);
  assert.equal(ovo.id, 'taco_ovo_galinha');

  const cuscuz = findTacoFood('cuscuz');
  assert.ok(cuscuz);
  assert.equal(cuscuz.id, 'taco_cuscuz_milho');

  const rawItems = parseMealTextToRawItems('comi dois ovos, cuscuz e café sem açúcar');
  assert.equal(rawItems.length, 3);
  assert.equal(rawItems[0].estimatedGrams, 100); // 2 ovos x 50g

  const draft = computeDeterministicMealDraft({
    summary: 'Café da manhã',
    rawItems,
    dateKey: '2026-12-04',
    timeHHMM: '08:15',
    mealType: 'breakfast',
    estimationBasis: 'textual_estimate',
    inputMethod: 'text_ai',
    analysisSource: 'taco_local',
  });

  // 2 ovos (100g: ~146kcal, ~13.3g prot) + cuscuz (135g: ~152.6kcal, ~3g prot) + café (150g: ~3kcal)
  assert.ok(draft.estimatedCaloriesKcal > 280 && draft.estimatedCaloriesKcal < 330);
  assert.ok(draft.estimatedProteinG > 14);
  assert.equal(draft.isEstimate, true);
});

test('recalculateSmartMealDraft recalcula totais quando usuário edita gramatura', () => {
  const initial = computeDeterministicMealDraft({
    summary: 'Almoço',
    rawItems: [
      { name: 'arroz integral', quantityLabel: '100 g', estimatedGrams: 100 },
      { name: 'frango grelhado', quantityLabel: '100 g', estimatedGrams: 100 },
    ],
    dateKey: '2026-12-04',
    timeHHMM: '12:30',
    mealType: 'lunch',
    estimationBasis: 'textual_estimate',
    inputMethod: 'text_ai',
    analysisSource: 'taco_local',
  });

  const doubled = recalculateSmartMealDraft({
    ...initial,
    items: initial.items.map((item) => ({ ...item, grams: item.grams * 2 })),
  });

  assert.ok(Math.abs(doubled.estimatedCaloriesKcal - initial.estimatedCaloriesKcal * 2) <= 2);
  assert.ok(Math.abs(doubled.estimatedProteinG - initial.estimatedProteinG * 2) <= 0.5);
});
