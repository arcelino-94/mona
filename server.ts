import 'dotenv/config';
import { GoogleGenAI, Type } from '@google/genai';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MONA_SYSTEM_PROMPT } from './src/services/mona-personality.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

function getStudioApiKey(): string | null {
  const raw = (process.env.API_KEY || process.env.GEMINI_API_KEY || '').trim();
  return raw.length > 0 ? raw : null;
}

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildContextPrompt(context: Record<string, unknown> | undefined): string {
  if (!context || typeof context !== 'object') {
    return '';
  }

  const lines: string[] = ['\n\nCONTEXTO ATUAL DO USUÁRIO (SOMENTE LEITURA):'];
  if (typeof context.nickname === 'string' && context.nickname.trim()) {
    lines.push(`- Apelido: ${context.nickname.trim().slice(0, 60)}`);
  }
  if (typeof context.personality === 'string') {
    lines.push(`- Personalidade selecionada: ${context.personality}`);
  }
  if (context.personality === 'acida' && typeof context.acidaIntensity === 'string') {
    lines.push(`- Intensidade da Ácida: ${context.acidaIntensity}`);
  }
  if (typeof context.responseLength === 'string') {
    lines.push(`- Tamanho preferido das respostas: ${context.responseLength}`);
  }
  if (typeof context.encouragementStyle === 'string') {
    lines.push(`- Estilo de incentivo: ${context.encouragementStyle}`);
  }
  lines.push(`- Emojis permitidos: ${context.useEmojis ? 'sim' : 'não (evite emojis)'}`);
  lines.push(
    `- Palavrões leves permitidos: ${context.allowProfanity ? 'com muita moderação' : 'não use palavrões'}`
  );
  if (Array.isArray(context.avoidedTopics) && context.avoidedTopics.length > 0) {
    lines.push(`- Temas a EVITAR rigorosamente: ${context.avoidedTopics.join(', ')}`);
  }
  if (Array.isArray(context.goals) && context.goals.length > 0) {
    lines.push(`- Objetivos: ${context.goals.join(', ')}`);
  }
  if (Array.isArray(context.dietaryRestrictions) && context.dietaryRestrictions.length > 0) {
    lines.push(`- Restrições alimentares: ${context.dietaryRestrictions.join(', ')}`);
  }
  if (Array.isArray(context.foodPreferences) && context.foodPreferences.length > 0) {
    lines.push(`- Preferências alimentares: ${context.foodPreferences.join(', ')}`);
  }
  if (Array.isArray(context.allergies) && context.allergies.length > 0) {
    lines.push(`- Alergias: ${context.allergies.join(', ')}`);
  }
  if (typeof context.dateKey === 'string' && typeof context.timeHHMM === 'string') {
    lines.push(
      `- Data e hora locais (${typeof context.timezone === 'string' ? context.timezone : 'America/Recife'}): ${context.dateKey} ${context.timeHHMM}`
    );
  }
  if (context.dailySummary && typeof context.dailySummary === 'object') {
    lines.push(`- Resumo real do dia até agora: ${JSON.stringify(context.dailySummary)}`);
  }
  lines.push(
    '- Se o usuário relatar o que comeu ou bebeu agora, responda naturalmente mantendo sua personalidade e inclua no campo mealProposalText uma descrição curta dos alimentos relatados para gerar o card de confirmação (nunca diga que já salvou antes da confirmação do usuário).'
  );

  return lines.join('\n');
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/mona/health', (_req: Request, res: Response) => {
    const apiKey = getStudioApiKey();
    res.json({
      available: Boolean(apiKey),
      provider: apiKey ? 'studio_gemini' : null,
    });
  });

  app.post('/api/mona/chat', async (req: Request, res: Response) => {
    const apiKey = getStudioApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'API_KEY_UNAVAILABLE',
        message: 'A chave gerenciada do AI Studio não está configurada neste ambiente.',
      });
      return;
    }

    const body = (req.body || {}) as {
      message?: unknown;
      history?: unknown;
      context?: Record<string, unknown>;
    };

    const userMessage = typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : '';
    if (!userMessage) {
      res.status(400).json({ error: 'INVALID_MESSAGE', message: 'Mensagem vazia.' });
      return;
    }

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-14) : [];
    const contents = rawHistory
      .filter(
        (item): item is { role: 'user' | 'assistant'; content: string } =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as { role?: unknown }).role === 'user' ||
            (item as { role?: unknown }).role === 'assistant') &&
          typeof (item as { content?: unknown }).content === 'string' &&
          (item as { content: string }).content.trim().length > 0
      )
      .map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: item.content.trim().slice(0, 2000) }],
      }));

    contents.push({
      role: 'user',
      parts: [{ text: userMessage }],
    });

    const systemInstruction = `${MONA_SYSTEM_PROMPT}${buildContextPrompt(body.context)}`;

    try {
      const ai = createGeminiClient(apiKey);
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description:
                  'Resposta conversacional da MONA em português do Brasil seguindo o tom configurado.',
              },
              mealProposalText: {
                type: Type.STRING,
                description:
                  'Se o usuário relatou uma refeição ou alimento consumido para registrar, descreva os itens e quantidades em texto curto (ex: "2 ovos cozidos, 150g cuscuz, 200ml café"). Caso contrário, string vazia.',
              },
            },
            required: ['reply', 'mealProposalText'],
          },
        },
      });

      const rawText = (response.text || '').trim();
      let reply = '';
      let mealProposalText: string | null = null;

      try {
        const parsed = JSON.parse(rawText) as { reply?: unknown; mealProposalText?: unknown };
        reply = typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
        mealProposalText =
          typeof parsed.mealProposalText === 'string' && parsed.mealProposalText.trim().length > 0
            ? parsed.mealProposalText.trim()
            : null;
      } catch {
        reply = rawText;
      }

      if (!reply) {
        res.status(502).json({
          error: 'EMPTY_GEMINI_RESPONSE',
          message: 'A MONA não conseguiu formular uma resposta agora. Tente novamente.',
        });
        return;
      }

      res.json({
        reply,
        mealProposalText,
        provider: 'studio_gemini',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Erro desconhecido';
      const status =
        msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')
          ? 403
          : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 502;
      res.status(status).json({
        error: 'GEMINI_REQUEST_FAILED',
        message: 'Não foi possível obter resposta da MONA neste momento. Tente novamente em instantes.',
      });
    }
  });

  app.post('/api/mona/analyze-meal', async (req: Request, res: Response) => {
    const apiKey = getStudioApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'API_KEY_UNAVAILABLE',
        message: 'A chave gerenciada do AI Studio não está configurada neste ambiente.',
      });
      return;
    }

    const body = (req.body || {}) as {
      text?: unknown;
      imageBase64?: unknown;
      mimeType?: unknown;
      mealTypeHint?: unknown;
    };

    const textInput = typeof body.text === 'string' ? body.text.trim().slice(0, 1200) : '';
    const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType =
      typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : 'image/jpeg';

    if (!textInput && !rawBase64) {
      res.status(400).json({
        error: 'EMPTY_MEAL_INPUT',
        message: 'Informe um texto ou envie uma foto do prato para análise.',
      });
      return;
    }

    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (rawBase64) {
      if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error: 'UNSUPPORTED_IMAGE_TYPE',
          message: 'Formato de imagem não suportado. Use JPG, PNG ou WebP.',
        });
        return;
      }
      const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '');
      if (cleanBase64.length > 7_500_000) {
        res.status(413).json({
          error: 'IMAGE_TOO_LARGE',
          message: 'A foto selecionada é muito grande. Tente uma imagem menor.',
        });
        return;
      }
      parts.push({
        inlineData: {
          mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
          data: cleanBase64,
        },
      });
    }

    const prompt = [
      'Identifique os alimentos e bebidas presentes na refeição descrita ou fotografada em português do Brasil.',
      textInput ? `Descrição da pessoa: "${textInput}".` : 'Analise apenas os itens visíveis na foto do prato.',
      typeof body.mealTypeHint === 'string'
        ? `Dica de refeição/horário: ${body.mealTypeHint}.`
        : '',
      'Para cada alimento identificado, informe: nome simples em português (ex: "Ovo de galinha", "Cuscuz de milho", "Café preto", "Arroz branco", "Frango grelhado"), porção legível (ex: "2 unidades", "1 fatia média"), peso estimado em gramas (ou ml se líquido), e uma estimativa aproximada de kcal/proteína/carboidrato/gordura para aquela porção (caso algum alimento não exista na tabela TACO padrão).',
      'Não invente itens não mencionados nem visíveis.',
    ]
      .filter(Boolean)
      .join('\n');

    parts.push({ text: prompt });

    try {
      const ai = createGeminiClient(apiKey);
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction:
            'Você é um assistente de identificação alimentar estruturada. Retorne apenas JSON válido em português do Brasil, sem recomendações clínicas.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mealType: {
                type: Type.STRING,
                description: 'Um de: breakfast, lunch, dinner, snack, other',
              },
              summary: {
                type: Type.STRING,
                description: 'Resumo curto da refeição em até 120 caracteres.',
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    quantityLabel: { type: Type.STRING },
                    estimatedGrams: { type: Type.NUMBER },
                    estimatedCaloriesKcal: { type: Type.NUMBER },
                    estimatedProteinG: { type: Type.NUMBER },
                    estimatedCarbsG: { type: Type.NUMBER },
                    estimatedFatG: { type: Type.NUMBER },
                  },
                  required: ['name', 'quantityLabel', 'estimatedGrams'],
                },
              },
            },
            required: ['mealType', 'summary', 'items'],
          },
        },
      });

      const rawText = (response.text || '').trim();
      const parsed = JSON.parse(rawText) as {
        mealType?: string;
        summary?: string;
        items?: Array<Record<string, unknown>>;
      };

      res.json({
        mealType: parsed.mealType || 'other',
        summary: parsed.summary || 'Refeição identificada',
        items: Array.isArray(parsed.items) ? parsed.items : [],
        provider: 'studio_gemini',
      });
    } catch {
      res.status(502).json({
        error: 'MEAL_ANALYSIS_FAILED',
        message: 'Não foi possível identificar os alimentos agora. Tente descrever ou editar manualmente.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`MONA server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
