import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import type { MealType, SmartMealDraft } from '../../types/mona';
import { computeSingleMealItem, recalculateSmartMealDraft } from '../../utils/tacoNutrition';

interface MealConfirmationCardProps {
  draft: SmartMealDraft;
  saving?: boolean;
  onConfirm: (finalDraft: SmartMealDraft) => Promise<void>;
  onCancel: () => void;
}

const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Café da manhã',
  lunch: 'Almoço',
  snack: 'Lanche',
  dinner: 'Jantar',
  other: 'Outra refeição',
};

export const MealConfirmationCard: React.FC<MealConfirmationCardProps> = ({
  draft,
  saving = false,
  onConfirm,
  onCancel,
}) => {
  const [editing, setEditing] = useState(false);
  const [localDraft, setLocalDraft] = useState<SmartMealDraft>(draft);
  const [newItemText, setNewItemText] = useState('');
  const [newItemGrams, setNewItemGrams] = useState('100');
  const [error, setError] = useState<string | null>(null);

  const handleUpdateGrams = (idx: number, gramsVal: number) => {
    const safeGrams = Number.isNaN(gramsVal) ? 0 : Math.max(1, Math.min(3000, gramsVal));
    const nextItems = localDraft.items.map((item, i) =>
      i === idx
        ? {
            ...item,
            grams: safeGrams,
            quantityLabel: `${safeGrams} g`,
          }
        : item
    );
    setLocalDraft(recalculateSmartMealDraft({ ...localDraft, items: nextItems }));
  };

  const handleUpdateItemName = (idx: number, name: string) => {
    const nextItems = localDraft.items.map((item, i) =>
      i === idx ? { ...item, name, tacoFoodId: undefined } : item
    );
    setLocalDraft(recalculateSmartMealDraft({ ...localDraft, items: nextItems }));
  };

  const handleRemoveItem = (idx: number) => {
    const nextItems = localDraft.items.filter((_, i) => i !== idx);
    setLocalDraft(recalculateSmartMealDraft({ ...localDraft, items: nextItems }));
  };

  const handleAddItem = () => {
    const clean = newItemText.trim();
    if (!clean) return;
    const grams = Math.max(1, Math.min(3000, Number(newItemGrams) || 100));
    const added = computeSingleMealItem({
      name: clean,
      quantityLabel: `${grams} g`,
      estimatedGrams: grams,
    });
    setLocalDraft(
      recalculateSmartMealDraft({
        ...localDraft,
        items: [...localDraft.items, added],
      })
    );
    setNewItemText('');
    setNewItemGrams('100');
  };

  const handleConfirm = async () => {
    if (!localDraft.summary.trim() || localDraft.items.length === 0) {
      setError('Inclua pelo menos um alimento e um resumo antes de confirmar.');
      return;
    }
    setError(null);
    await onConfirm(recalculateSmartMealDraft(localDraft));
  };

  return (
    <div
      role="region"
      aria-label="Confirmação de registro alimentar"
      className="rounded-3xl bg-[#FAF7FB] dark:bg-[#120A17] border border-[#B3465F]/45 dark:border-[#D96B84]/50 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-medium text-[#B3465F] dark:text-[#D96B84]">
            Confira antes de salvar ·{' '}
            {localDraft.inputMethod === 'photo_ephemeral' ? 'Foto analisada' : 'Texto analisado'} ·
            Cálculo TACO
          </p>
          <h4 className="font-display text-lg sm:text-xl font-semibold text-[#23112B] dark:text-[#F6EFF9] break-words">
            {localDraft.summary}
          </h4>
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
            {MEAL_TYPE_LABELS[localDraft.mealType]} ·{' '}
            <span className="font-mono tabular-nums">{localDraft.timeHHMM}</span>
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <p className="font-mono text-xl font-semibold tabular-nums text-[#23112B] dark:text-[#F6EFF9]">
            {localDraft.estimatedCaloriesKcal} kcal
          </p>
          <p className="font-mono text-xs tabular-nums text-[#64506F] dark:text-[#B79FC9]">
            P {localDraft.estimatedProteinG}g · C {localDraft.estimatedCarbsG}g · G{' '}
            {localDraft.estimatedFatG}g
          </p>
        </div>
      </div>

      {/* Identified Items */}
      <div className="space-y-2">
        {localDraft.items.map((item, idx) => (
          <div
            key={`${item.name}-${idx}`}
            className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
          >
            {editing ? (
              <div className="flex-1 flex flex-wrap items-center gap-2 min-w-0">
                <input
                  type="text"
                  aria-label={`Nome do item ${idx + 1}`}
                  value={item.name}
                  onChange={(e) => handleUpdateItemName(idx, e.target.value)}
                  className="flex-1 min-w-[140px] min-h-[38px] rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] px-2.5 text-xs"
                />
                <label className="inline-flex items-center gap-1 text-xs">
                  <input
                    type="number"
                    min={1}
                    max={3000}
                    aria-label={`Gramas do item ${idx + 1}`}
                    value={item.grams}
                    onChange={(e) => handleUpdateGrams(idx, Number(e.target.value))}
                    className="w-20 min-h-[38px] rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] px-2 text-xs font-mono tabular-nums"
                  />
                  <span className="text-[#64506F] dark:text-[#B79FC9]">g</span>
                </label>
                <button
                  type="button"
                  onClick={() => handleRemoveItem(idx)}
                  aria-label={`Remover ${item.name}`}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#B3465F] hover:bg-[#B3465F]/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#23112B] dark:text-[#F6EFF9]">
                  {item.name}
                </p>
                <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
                  {item.quantityLabel} · <span className="font-mono tabular-nums">{item.grams}g</span>
                  {item.source === 'taco' && item.matchedTacoName
                    ? ` · TACO: ${item.matchedTacoName}`
                    : ' · Estimativa'}
                </p>
              </div>
            )}

            <div className="text-xs font-mono tabular-nums text-[#5B2358] dark:text-[#E8D6F5] shrink-0">
              {item.caloriesKcal} kcal · {item.proteinG}g prot
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="space-y-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="text-xs space-y-1">
              <span className="block font-medium text-[#64506F] dark:text-[#B79FC9]">Refeição</span>
              <select
                value={localDraft.mealType}
                onChange={(e) =>
                  setLocalDraft({ ...localDraft, mealType: e.target.value as MealType })
                }
                className="w-full min-h-[40px] rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] px-2.5 text-xs"
              >
                {Object.entries(MEAL_TYPE_LABELS).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs space-y-1">
              <span className="block font-medium text-[#64506F] dark:text-[#B79FC9]">Horário</span>
              <input
                type="time"
                value={localDraft.timeHHMM}
                onChange={(e) => setLocalDraft({ ...localDraft, timeHHMM: e.target.value })}
                className="w-full min-h-[40px] rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] px-2.5 text-xs font-mono tabular-nums"
              />
            </label>

            <label className="text-xs space-y-1">
              <span className="block font-medium text-[#64506F] dark:text-[#B79FC9]">Resumo</span>
              <input
                type="text"
                maxLength={200}
                value={localDraft.summary}
                onChange={(e) => setLocalDraft({ ...localDraft, summary: e.target.value })}
                className="w-full min-h-[40px] rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] px-2.5 text-xs"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Adicionar alimento (ex: banana)"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              className="flex-1 min-w-[160px] min-h-[40px] rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] px-3 text-xs"
            />
            <input
              type="number"
              min={1}
              max={3000}
              aria-label="Gramas do novo alimento"
              value={newItemGrams}
              onChange={(e) => setNewItemGrams(e.target.value)}
              className="w-20 min-h-[40px] rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] px-2.5 text-xs font-mono tabular-nums"
            />
            <button
              type="button"
              onClick={handleAddItem}
              className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Adicionar</span>
            </button>
          </div>

          <label className="block text-xs space-y-1">
            <span className="block font-medium text-[#64506F] dark:text-[#B79FC9]">
              Observações (opcional)
            </span>
            <input
              type="text"
              maxLength={600}
              value={localDraft.notes}
              onChange={(e) => setLocalDraft({ ...localDraft, notes: e.target.value })}
              placeholder="Ex: sem açúcar, feito na airfryer"
              className="w-full min-h-[40px] rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] px-3 text-xs"
            />
          </label>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-[#B3465F] dark:text-[#D96B84]">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-xs sm:text-sm font-medium text-[#64506F] dark:text-[#B79FC9] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          <span>Cancelar</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => setEditing((prev) => !prev)}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-xs sm:text-sm font-medium text-[#5B2358] dark:text-[#E8D6F5] cursor-pointer"
        >
          <Pencil className="w-4 h-4" aria-hidden="true" />
          <span>{editing ? 'Concluir edição' : 'Editar'}</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleConfirm()}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] disabled:opacity-60 text-white dark:text-[#19091B] text-xs sm:text-sm font-semibold cursor-pointer"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? 'Salvando...' : 'Confirmar'}</span>
        </button>
      </div>
    </div>
  );
};
