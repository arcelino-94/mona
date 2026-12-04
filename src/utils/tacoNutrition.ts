import type {
  EstimationBasis,
  MealType,
  RecordInputMethod,
  SmartMealDraft,
  SmartMealItemDraft,
} from '../types/mona';

export interface TacoFoodEntry {
  id: string;
  name: string;
  aliases: string[];
  defaultPortionGrams: number;
  defaultPortionLabel: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

/**
 * Base determinística inspirada na Tabela Brasileira de Composição de Alimentos (TACO / UNICAMP).
 * Valores por 100 g (ou 100 ml para líquidos).
 */
export const TACO_FOOD_DATABASE: TacoFoodEntry[] = [
  {
    id: 'taco_ovo_galinha',
    name: 'Ovo de galinha (cozido/mexido)',
    aliases: ['ovo', 'ovos', 'ovo cozido', 'ovos cozidos', 'ovo mexido', 'ovos mexidos', 'omelete'],
    defaultPortionGrams: 50,
    defaultPortionLabel: '1 unidade média',
    kcalPer100g: 146,
    proteinPer100g: 13.3,
    carbsPer100g: 0.6,
    fatPer100g: 9.5,
  },
  {
    id: 'taco_ovo_frito',
    name: 'Ovo de galinha frito',
    aliases: ['ovo frito', 'ovos fritos'],
    defaultPortionGrams: 50,
    defaultPortionLabel: '1 unidade média',
    kcalPer100g: 240,
    proteinPer100g: 15.6,
    carbsPer100g: 1.2,
    fatPer100g: 18.6,
  },
  {
    id: 'taco_cuscuz_milho',
    name: 'Cuscuz de milho cozido',
    aliases: ['cuscuz', 'cuscuz de milho', 'cuscuz nordestino', 'flocao', 'flocão'],
    defaultPortionGrams: 130,
    defaultPortionLabel: '1 fatia média',
    kcalPer100g: 113,
    proteinPer100g: 2.2,
    carbsPer100g: 25.3,
    fatPer100g: 0.7,
  },
  {
    id: 'taco_cafe_preto',
    name: 'Café infusão (sem açúcar)',
    aliases: ['cafe', 'café', 'cafe preto', 'café preto', 'espresso', 'cafezinho'],
    defaultPortionGrams: 150,
    defaultPortionLabel: '1 xícara',
    kcalPer100g: 4,
    proteinPer100g: 0.2,
    carbsPer100g: 0.7,
    fatPer100g: 0,
  },
  {
    id: 'taco_cafe_leite',
    name: 'Café com leite',
    aliases: ['cafe com leite', 'café com leite', 'pingado'],
    defaultPortionGrams: 200,
    defaultPortionLabel: '1 xícara grande',
    kcalPer100g: 42,
    proteinPer100g: 2.0,
    carbsPer100g: 3.4,
    fatPer100g: 2.1,
  },
  {
    id: 'taco_pao_frances',
    name: 'Pão francês',
    aliases: ['pao', 'pão', 'pao frances', 'pão francês', 'cacetinho'],
    defaultPortionGrams: 50,
    defaultPortionLabel: '1 unidade',
    kcalPer100g: 300,
    proteinPer100g: 8.0,
    carbsPer100g: 58.6,
    fatPer100g: 3.1,
  },
  {
    id: 'taco_tapioca',
    name: 'Tapioca (goma hidratada)',
    aliases: ['tapioca', 'beiju', 'goma de tapioca'],
    defaultPortionGrams: 70,
    defaultPortionLabel: '1 unidade média',
    kcalPer100g: 240,
    proteinPer100g: 0.2,
    carbsPer100g: 59.5,
    fatPer100g: 0,
  },
  {
    id: 'taco_arroz_branco',
    name: 'Arroz branco cozido',
    aliases: ['arroz', 'arroz branco', 'arroz cozido'],
    defaultPortionGrams: 120,
    defaultPortionLabel: '4 colheres de sopa',
    kcalPer100g: 128,
    proteinPer100g: 2.5,
    carbsPer100g: 28.1,
    fatPer100g: 0.2,
  },
  {
    id: 'taco_arroz_integral',
    name: 'Arroz integral cozido',
    aliases: ['arroz integral'],
    defaultPortionGrams: 120,
    defaultPortionLabel: '4 colheres de sopa',
    kcalPer100g: 124,
    proteinPer100g: 2.6,
    carbsPer100g: 25.8,
    fatPer100g: 1.0,
  },
  {
    id: 'taco_feijao_carioca',
    name: 'Feijão carioca/preto cozido',
    aliases: ['feijao', 'feijão', 'feijao carioca', 'feijão carioca', 'feijao preto', 'feijão preto'],
    defaultPortionGrams: 100,
    defaultPortionLabel: '1 concha média',
    kcalPer100g: 76,
    proteinPer100g: 4.8,
    carbsPer100g: 13.6,
    fatPer100g: 0.5,
  },
  {
    id: 'taco_frango_grelhado',
    name: 'Peito de frango grelhado',
    aliases: ['frango', 'frango grelhado', 'peito de frango', 'file de frango', 'filé de frango'],
    defaultPortionGrams: 120,
    defaultPortionLabel: '1 filé médio',
    kcalPer100g: 159,
    proteinPer100g: 32.0,
    carbsPer100g: 0,
    fatPer100g: 2.5,
  },
  {
    id: 'taco_carne_bovina',
    name: 'Carne bovina grelhada (patinho/contrafilé)',
    aliases: ['carne', 'bife', 'carne grelhada', 'patinho', 'carne moida', 'carne moída'],
    defaultPortionGrams: 120,
    defaultPortionLabel: '1 bife médio',
    kcalPer100g: 219,
    proteinPer100g: 35.9,
    carbsPer100g: 0,
    fatPer100g: 7.3,
  },
  {
    id: 'taco_peixe_grelhado',
    name: 'Filé de peixe grelhado / tilápia',
    aliases: ['peixe', 'tilapia', 'tilápia', 'peixe grelhado', 'salmao', 'salmão'],
    defaultPortionGrams: 120,
    defaultPortionLabel: '1 filé médio',
    kcalPer100g: 128,
    proteinPer100g: 26.2,
    carbsPer100g: 0,
    fatPer100g: 2.7,
  },
  {
    id: 'taco_macarrao',
    name: 'Macarrão cozido',
    aliases: ['macarrao', 'macarrão', 'massa', 'espaguete'],
    defaultPortionGrams: 140,
    defaultPortionLabel: '1 pegador cheio',
    kcalPer100g: 158,
    proteinPer100g: 5.8,
    carbsPer100g: 30.9,
    fatPer100g: 0.9,
  },
  {
    id: 'taco_batata_doce',
    name: 'Batata-doce cozida',
    aliases: ['batata doce', 'batata-doce'],
    defaultPortionGrams: 130,
    defaultPortionLabel: '1 unidade pequena',
    kcalPer100g: 77,
    proteinPer100g: 0.6,
    carbsPer100g: 18.4,
    fatPer100g: 0.1,
  },
  {
    id: 'taco_macaxeira',
    name: 'Macaxeira / mandioca cozida',
    aliases: ['macaxeira', 'mandioca', 'aipim'],
    defaultPortionGrams: 120,
    defaultPortionLabel: '2 pedaços médios',
    kcalPer100g: 125,
    proteinPer100g: 0.6,
    carbsPer100g: 30.1,
    fatPer100g: 0.3,
  },
  {
    id: 'taco_banana',
    name: 'Banana prata/nanica',
    aliases: ['banana', 'banana prata', 'banana nanica'],
    defaultPortionGrams: 85,
    defaultPortionLabel: '1 unidade média',
    kcalPer100g: 98,
    proteinPer100g: 1.3,
    carbsPer100g: 26.0,
    fatPer100g: 0.1,
  },
  {
    id: 'taco_maca',
    name: 'Maçã com casca',
    aliases: ['maca', 'maçã'],
    defaultPortionGrams: 130,
    defaultPortionLabel: '1 unidade média',
    kcalPer100g: 56,
    proteinPer100g: 0.3,
    carbsPer100g: 15.2,
    fatPer100g: 0,
  },
  {
    id: 'taco_mamao',
    name: 'Mamão formosa/papaia',
    aliases: ['mamao', 'mamão'],
    defaultPortionGrams: 150,
    defaultPortionLabel: '1 fatia média',
    kcalPer100g: 45,
    proteinPer100g: 0.8,
    carbsPer100g: 11.6,
    fatPer100g: 0.1,
  },
  {
    id: 'taco_abacate',
    name: 'Abacate',
    aliases: ['abacate', 'guacamole'],
    defaultPortionGrams: 90,
    defaultPortionLabel: '3 colheres de sopa',
    kcalPer100g: 96,
    proteinPer100g: 1.2,
    carbsPer100g: 6.0,
    fatPer100g: 8.4,
  },
  {
    id: 'taco_aveia',
    name: 'Aveia em flocos',
    aliases: ['aveia', 'flocos de aveia'],
    defaultPortionGrams: 30,
    defaultPortionLabel: '2 colheres de sopa',
    kcalPer100g: 394,
    proteinPer100g: 13.9,
    carbsPer100g: 66.6,
    fatPer100g: 8.5,
  },
  {
    id: 'taco_iogurte_natural',
    name: 'Iogurte natural integral',
    aliases: ['iogurte', 'iogurte natural'],
    defaultPortionGrams: 170,
    defaultPortionLabel: '1 pote',
    kcalPer100g: 61,
    proteinPer100g: 3.5,
    carbsPer100g: 4.7,
    fatPer100g: 3.3,
  },
  {
    id: 'taco_leite_integral',
    name: 'Leite de vaca integral',
    aliases: ['leite', 'leite integral'],
    defaultPortionGrams: 200,
    defaultPortionLabel: '1 copo',
    kcalPer100g: 60,
    proteinPer100g: 3.2,
    carbsPer100g: 4.7,
    fatPer100g: 3.2,
  },
  {
    id: 'taco_queijo_coalho',
    name: 'Queijo coalho / minas',
    aliases: ['queijo', 'queijo coalho', 'queijo minas', 'mussarela', 'mucarela'],
    defaultPortionGrams: 40,
    defaultPortionLabel: '2 fatias',
    kcalPer100g: 320,
    proteinPer100g: 21.2,
    carbsPer100g: 1.8,
    fatPer100g: 25.0,
  },
  {
    id: 'taco_salada_verde',
    name: 'Salada verde (alface, tomate, folhas)',
    aliases: ['salada', 'alface', 'tomate', 'rucula', 'rúcula', 'legumes', 'verduras'],
    defaultPortionGrams: 100,
    defaultPortionLabel: '1 prato de sobremesa',
    kcalPer100g: 18,
    proteinPer100g: 1.1,
    carbsPer100g: 3.2,
    fatPer100g: 0.2,
  },
  {
    id: 'taco_manteiga',
    name: 'Manteiga',
    aliases: ['manteiga', 'requeijao', 'requeijão'],
    defaultPortionGrams: 10,
    defaultPortionLabel: '1 ponta de faca / colher chá',
    kcalPer100g: 726,
    proteinPer100g: 0.4,
    carbsPer100g: 0.1,
    fatPer100g: 82.4,
  },
  {
    id: 'taco_azeite',
    name: 'Azeite de oliva',
    aliases: ['azeite', 'azeite de oliva'],
    defaultPortionGrams: 10,
    defaultPortionLabel: '1 colher de sopa rasa',
    kcalPer100g: 884,
    proteinPer100g: 0,
    carbsPer100g: 0,
    fatPer100g: 100.0,
  },
  {
    id: 'taco_suco_laranja',
    name: 'Suco de laranja natural',
    aliases: ['suco', 'suco de laranja'],
    defaultPortionGrams: 240,
    defaultPortionLabel: '1 copo',
    kcalPer100g: 45,
    proteinPer100g: 0.7,
    carbsPer100g: 10.4,
    fatPer100g: 0.1,
  },
];

const PT_NUMBER_WORDS: Record<string, number> = {
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  três: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  meio: 0.5,
  meia: 0.5,
};

export function normalizeFoodText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findTacoFood(queryName: string): TacoFoodEntry | null {
  const normalized = normalizeFoodText(queryName);
  if (!normalized) return null;

  let best: { entry: TacoFoodEntry; score: number } | null = null;
  for (const entry of TACO_FOOD_DATABASE) {
    const candidates = [entry.name, ...entry.aliases].map(normalizeFoodText);
    for (const candidate of candidates) {
      if (candidate === normalized) {
        return entry;
      }
      if (normalized.includes(candidate) || candidate.includes(normalized)) {
        const score = candidate.length;
        if (!best || score > best.score) {
          best = { entry, score };
        }
      }
    }
  }

  return best ? best.entry : null;
}

export interface RawIdentifiedMealItem {
  name: string;
  quantityLabel?: string;
  estimatedGrams?: number;
  estimatedCaloriesKcal?: number;
  estimatedProteinG?: number;
  estimatedCarbsG?: number;
  estimatedFatG?: number;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function computeSingleMealItem(raw: RawIdentifiedMealItem): SmartMealItemDraft {
  const taco = findTacoFood(raw.name);
  const grams =
    typeof raw.estimatedGrams === 'number' && Number.isFinite(raw.estimatedGrams) && raw.estimatedGrams > 0
      ? Math.round(Math.min(Math.max(raw.estimatedGrams, 1), 3000))
      : taco
        ? taco.defaultPortionGrams
        : 100;

  if (taco) {
    const factor = grams / 100;
    return {
      name: raw.name.trim() || taco.name,
      quantityLabel: (raw.quantityLabel || `${grams} g`).trim(),
      grams,
      tacoFoodId: taco.id,
      matchedTacoName: taco.name,
      caloriesKcal: Math.round(taco.kcalPer100g * factor),
      proteinG: round1(taco.proteinPer100g * factor),
      carbsG: round1(taco.carbsPer100g * factor),
      fatG: round1(taco.fatPer100g * factor),
      source: 'taco',
    };
  }

  return {
    name: raw.name.trim() || 'Alimento',
    quantityLabel: (raw.quantityLabel || `${grams} g`).trim(),
    grams,
    caloriesKcal: Math.max(0, Math.round(raw.estimatedCaloriesKcal ?? grams * 1.4)),
    proteinG: Math.max(0, round1(raw.estimatedProteinG ?? 0)),
    carbsG: Math.max(0, round1(raw.estimatedCarbsG ?? 0)),
    fatG: Math.max(0, round1(raw.estimatedFatG ?? 0)),
    source: 'estimated',
  };
}

export function recalculateSmartMealDraft(draft: SmartMealDraft): SmartMealDraft {
  const recalculatedItems = draft.items.map((item) => {
    const taco = item.tacoFoodId
      ? TACO_FOOD_DATABASE.find((entry) => entry.id === item.tacoFoodId) || findTacoFood(item.name)
      : findTacoFood(item.name);
    const safeGrams = Math.max(1, Math.min(3000, Math.round(item.grams || 100)));

    if (taco) {
      const factor = safeGrams / 100;
      return {
        ...item,
        grams: safeGrams,
        tacoFoodId: taco.id,
        matchedTacoName: taco.name,
        caloriesKcal: Math.round(taco.kcalPer100g * factor),
        proteinG: round1(taco.proteinPer100g * factor),
        carbsG: round1(taco.carbsPer100g * factor),
        fatG: round1(taco.fatPer100g * factor),
        source: 'taco' as const,
      };
    }

    return {
      ...item,
      grams: safeGrams,
    };
  });

  const totals = recalculatedItems.reduce(
    (acc, item) => ({
      kcal: acc.kcal + item.caloriesKcal,
      protein: acc.protein + item.proteinG,
      carbs: acc.carbs + item.carbsG,
      fat: acc.fat + item.fatG,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return {
    ...draft,
    items: recalculatedItems,
    estimatedCaloriesKcal: Math.round(totals.kcal),
    estimatedProteinG: round1(totals.protein),
    estimatedCarbsG: round1(totals.carbs),
    estimatedFatG: round1(totals.fat),
  };
}

export function guessMealTypeByTime(timeHHMM: string): MealType {
  const hour = Number(timeHHMM.split(':')[0]);
  if (Number.isNaN(hour)) return 'other';
  if (hour >= 5 && hour < 10) return 'breakfast';
  if (hour >= 11 && hour < 15) return 'lunch';
  if (hour >= 15 && hour < 18) return 'snack';
  if (hour >= 18 && hour <= 23) return 'dinner';
  return 'other';
}

export function parseMealTextToRawItems(rawText: string): RawIdentifiedMealItem[] {
  const cleaned = rawText
    .replace(/^(comi|almocei|jantei|tomei|bebi|lanchei|consumi|registra|registrar)\s+/i, '')
    .trim();

  if (!cleaned) return [];

  const segments = cleaned
    .split(/\s*(?:,|\+|;|\be\b|\bcom\b)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const parsed: RawIdentifiedMealItem[] = [];

  for (const segment of segments) {
    const gramsMatch = segment.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|gramas|ml)\b/i);
    if (gramsMatch) {
      const grams = Math.round(Number(gramsMatch[1].replace(',', '.')));
      const nameOnly = segment.replace(gramsMatch[0], '').replace(/\bde\b/gi, '').trim();
      parsed.push({
        name: nameOnly || segment,
        quantityLabel: gramsMatch[0].trim(),
        estimatedGrams: grams,
      });
      continue;
    }

    const tokens = segment.split(/\s+/);
    const firstNorm = normalizeFoodText(tokens[0] || '');
    let count = 1;
    let remainingText = segment;

    if (/^\d+$/.test(firstNorm)) {
      count = Math.max(1, Math.min(12, Number(firstNorm)));
      remainingText = tokens.slice(1).join(' ');
    } else if (firstNorm in PT_NUMBER_WORDS) {
      count = PT_NUMBER_WORDS[firstNorm];
      remainingText = tokens.slice(1).join(' ');
    }

    const taco = findTacoFood(remainingText) || findTacoFood(segment);
    if (taco) {
      const grams = Math.round(taco.defaultPortionGrams * count);
      const unitLabel =
        count === 1
          ? taco.defaultPortionLabel
          : `${count}x (${grams} ${taco.id.includes('cafe') || taco.id.includes('leite') || taco.id.includes('suco') ? 'ml' : 'g'})`;
      parsed.push({
        name: remainingText || taco.name,
        quantityLabel: unitLabel,
        estimatedGrams: grams,
      });
    } else if (remainingText.trim().length > 1) {
      parsed.push({
        name: remainingText.trim(),
        quantityLabel: count === 1 ? '1 porção' : `${count} porções`,
        estimatedGrams: Math.round(100 * count),
      });
    }
  }

  return parsed;
}

export function computeDeterministicMealDraft(params: {
  summary: string;
  rawItems: RawIdentifiedMealItem[];
  dateKey: string;
  timeHHMM: string;
  mealType?: MealType;
  estimationBasis: EstimationBasis;
  inputMethod: RecordInputMethod;
  analysisSource: SmartMealDraft['analysisSource'];
  notes?: string;
}): SmartMealDraft {
  const computedItems = params.rawItems.map(computeSingleMealItem);
  const validMealType: MealType =
    params.mealType && ['breakfast', 'lunch', 'dinner', 'snack', 'other'].includes(params.mealType)
      ? params.mealType
      : guessMealTypeByTime(params.timeHHMM);

  const summary =
    params.summary.trim() ||
    computedItems.map((i) => `${i.quantityLabel} ${i.name}`).join(', ') ||
    'Refeição';

  const baseDraft: SmartMealDraft = {
    dateKey: params.dateKey,
    timeHHMM: params.timeHHMM,
    mealType: validMealType,
    summary: summary.slice(0, 200),
    items: computedItems,
    estimatedCaloriesKcal: 0,
    estimatedProteinG: 0,
    estimatedCarbsG: 0,
    estimatedFatG: 0,
    isEstimate: true,
    estimationBasis: params.estimationBasis,
    inputMethod: params.inputMethod,
    notes: params.notes || '',
    analysisSource: params.analysisSource,
  };

  return recalculateSmartMealDraft(baseDraft);
}
