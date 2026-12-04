import {
  DEFAULT_TIMEZONE,
  type MealType,
  type SmartMealDraft,
} from '../types/mona';
import {
  computeDeterministicMealDraft,
  guessMealTypeByTime,
  parseMealTextToRawItems,
  type RawIdentifiedMealItem,
} from '../utils/tacoNutrition';
import { sanitizeText } from '../utils/validation';
import {
  checkStudioGeminiAvailability,
  getDateAndTimeInTimezone,
  resolveMonaBackendUrl,
} from './conversation.service';
import { logEvent } from './events.service';
import { auth } from './firebase';
import { createNutritionLog } from './records.service';

interface AnalyzeEndpointResponse {
  mealType?: string;
  summary?: string;
  items?: RawIdentifiedMealItem[];
}

function normalizeMealType(raw?: string, fallbackTimeHHMM?: string): MealType {
  if (
    raw === 'breakfast' ||
    raw === 'lunch' ||
    raw === 'dinner' ||
    raw === 'snack' ||
    raw === 'other'
  ) {
    return raw;
  }
  return guessMealTypeByTime(fallbackTimeHHMM || '12:00');
}

async function callMealAnalyzerEndpoint(params: {
  text?: string;
  imageBase64?: string;
  mimeType?: string;
  mealTypeHint?: string;
  backendUrlOverride?: string | null;
}): Promise<{ payload: AnalyzeEndpointResponse; source: 'worker_gemini' | 'studio_gemini' } | null> {
  const workerUrl =
    params.backendUrlOverride !== undefined
      ? resolveMonaBackendUrl(params.backendUrlOverride)
      : resolveMonaBackendUrl();

  if (workerUrl) {
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      const workerEndpoint = `${workerUrl.replace(/\/chat$/, '')}/analyze-meal`;
      const res = await fetch(workerEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: params.text,
          imageBase64: params.imageBase64,
          mimeType: params.mimeType,
          mealTypeHint: params.mealTypeHint,
        }),
      });
      if (res.ok) {
        return {
          payload: (await res.json()) as AnalyzeEndpointResponse,
          source: 'worker_gemini',
        };
      }
    }
  }

  const studioOk = await checkStudioGeminiAvailability();
  if (!studioOk) return null;

  const res = await fetch('/api/mona/analyze-meal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: params.text,
      imageBase64: params.imageBase64,
      mimeType: params.mimeType,
      mealTypeHint: params.mealTypeHint,
    }),
  });

  if (!res.ok) {
    let msg = 'Não foi possível analisar a refeição agora.';
    try {
      const err = (await res.json()) as { message?: string };
      if (err.message) msg = err.message;
    } catch {
      // Ignore
    }
    throw new Error(msg);
  }

  return {
    payload: (await res.json()) as AnalyzeEndpointResponse,
    source: 'studio_gemini',
  };
}

export async function analyzeMealFromText(params: {
  text: string;
  timezone?: string;
  backendUrlOverride?: string | null;
}): Promise<SmartMealDraft> {
  const cleanText = sanitizeText(params.text, 1000);
  if (!cleanText) {
    throw new Error('Descreva o que você comeu ou bebeu antes de analisar.');
  }

  const { dateKey, timeHHMM } = getDateAndTimeInTimezone(params.timezone || DEFAULT_TIMEZONE);

  try {
    const aiResult = await callMealAnalyzerEndpoint({
      text: cleanText,
      mealTypeHint: timeHHMM,
      backendUrlOverride: params.backendUrlOverride,
    });

    if (aiResult && Array.isArray(aiResult.payload.items) && aiResult.payload.items.length > 0) {
      return computeDeterministicMealDraft({
        summary: aiResult.payload.summary || cleanText,
        rawItems: aiResult.payload.items,
        dateKey,
        timeHHMM,
        mealType: normalizeMealType(aiResult.payload.mealType, timeHHMM),
        estimationBasis: 'textual_estimate',
        inputMethod: 'text_ai',
        analysisSource: aiResult.source,
      });
    }
  } catch {
    // Se a IA estiver temporariamente indisponível, seguimos com o parser TACO determinístico para texto.
  }

  const localItems = parseMealTextToRawItems(cleanText);
  if (localItems.length === 0) {
    throw new Error('Não consegui separar os alimentos. Tente usar vírgulas (ex: "2 ovos, cuscuz, café").');
  }

  return computeDeterministicMealDraft({
    summary: cleanText,
    rawItems: localItems,
    dateKey,
    timeHHMM,
    mealType: guessMealTypeByTime(timeHHMM),
    estimationBasis: 'textual_estimate',
    inputMethod: 'text_ai',
    analysisSource: 'taco_local',
  });
}

async function compressImageFileToBase64(
  file: File
): Promise<{ base64: string; mimeType: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => {
        const commaIdx = dataUrl.indexOf(',');
        resolve({
          base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
          mimeType: file.type || 'image/jpeg',
        });
      };
      img.onload = () => {
        const maxSide = 1024;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const commaIdx = dataUrl.indexOf(',');
          resolve({
            base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
            mimeType: file.type || 'image/jpeg',
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.82);
        const commaIdx = compressedUrl.indexOf(',');
        resolve({
          base64: commaIdx >= 0 ? compressedUrl.slice(commaIdx + 1) : compressedUrl,
          mimeType: 'image/jpeg',
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function analyzeMealFromPhoto(params: {
  file: File;
  textHint?: string;
  timezone?: string;
  backendUrlOverride?: string | null;
}): Promise<SmartMealDraft> {
  const { dateKey, timeHHMM } = getDateAndTimeInTimezone(params.timezone || DEFAULT_TIMEZONE);
  const { base64, mimeType } = await compressImageFileToBase64(params.file);

  const aiResult = await callMealAnalyzerEndpoint({
    text: params.textHint?.trim() || undefined,
    imageBase64: base64,
    mimeType,
    mealTypeHint: timeHHMM,
    backendUrlOverride: params.backendUrlOverride,
  });

  if (!aiResult) {
    throw new Error(
      'O reconhecimento de foto do prato exige conexão com o Gemini do AI Studio ou com o Worker em produção. Enquanto isso, você pode descrever os alimentos por texto para calcular pela tabela TACO.'
    );
  }

  if (!Array.isArray(aiResult.payload.items) || aiResult.payload.items.length === 0) {
    throw new Error(
      'Não foi possível identificar alimentos visíveis nessa foto. Tente outra foto ou registre por texto.'
    );
  }

  return computeDeterministicMealDraft({
    summary: aiResult.payload.summary || 'Refeição por foto',
    rawItems: aiResult.payload.items,
    dateKey,
    timeHHMM,
    mealType: normalizeMealType(aiResult.payload.mealType, timeHHMM),
    estimationBasis: 'visual_estimate',
    inputMethod: 'photo_ephemeral',
    analysisSource: aiResult.source,
  });
}

export async function confirmAndSaveSmartMeal(uid: string, draft: SmartMealDraft): Promise<string> {
  const itemsFormatted = draft.items
    .map((item) => `${item.quantityLabel} de ${item.name} (${item.grams}g)`)
    .filter((line) => line.trim().length > 0);

  const recordId = await createNutritionLog(uid, {
    dateKey: draft.dateKey,
    timeHHMM: draft.timeHHMM,
    mealType: draft.mealType,
    summary: draft.summary,
    items: itemsFormatted.length > 0 ? itemsFormatted : [draft.summary],
    estimatedCaloriesKcal: draft.estimatedCaloriesKcal,
    estimatedProteinG: draft.estimatedProteinG,
    estimatedCarbsG: draft.estimatedCarbsG,
    estimatedFatG: draft.estimatedFatG,
    isEstimate: draft.isEstimate,
    estimationBasis: draft.estimationBasis,
    inputMethod: draft.inputMethod,
    notes: draft.notes,
  });

  try {
    await logEvent(uid, {
      type: 'record_logged',
      source: 'diary',
      dateKey: draft.dateKey,
      summary: sanitizeText(`Refeição confirmada: ${draft.summary}`, 120),
    });
  } catch {
    // Evento auxiliar não bloqueia salvamento confirmado
  }

  return recordId;
}
