import type { MonaTab } from '../types/mona';

export type QuickActionKind =
  | 'nutrition_text'
  | 'nutrition_photo'
  | 'hydration'
  | 'activity'
  | 'sleep'
  | 'mood';

export interface ParsedHashRoute {
  tab: MonaTab;
  action?: QuickActionKind;
  prompt?: string;
}

const VALID_TABS: MonaTab[] = ['inicio', 'mona', 'diario', 'evolucao', 'perfil'];
const VALID_ACTIONS: QuickActionKind[] = [
  'nutrition_text',
  'nutrition_photo',
  'hydration',
  'activity',
  'sleep',
  'mood',
];

export function parseHashRoute(rawHash: string): ParsedHashRoute {
  const cleaned = rawHash.replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { tab: 'inicio' };
  }

  const qIndex = cleaned.indexOf('?');
  const pathPart = (qIndex >= 0 ? cleaned.slice(0, qIndex) : cleaned).toLowerCase();
  const queryPart = qIndex >= 0 ? cleaned.slice(qIndex + 1) : '';

  const tab = VALID_TABS.includes(pathPart as MonaTab) ? (pathPart as MonaTab) : 'inicio';
  if (!queryPart) {
    return { tab };
  }

  const params = new URLSearchParams(queryPart);
  const rawAction = params.get('action') as QuickActionKind | null;
  const action = rawAction && VALID_ACTIONS.includes(rawAction) ? rawAction : undefined;
  const rawPrompt = params.get('prompt')?.trim();
  const prompt = rawPrompt ? rawPrompt.slice(0, 400) : undefined;

  return {
    tab,
    ...(action ? { action } : {}),
    ...(prompt ? { prompt } : {}),
  };
}

export function buildHashRoute(route: ParsedHashRoute): string {
  const params = new URLSearchParams();
  if (route.action) {
    params.set('action', route.action);
  }
  if (route.prompt && route.prompt.trim()) {
    params.set('prompt', route.prompt.trim().slice(0, 400));
  }
  const qs = params.toString();
  return qs ? `#${route.tab}?${qs}` : `#${route.tab}`;
}
