import { Check, Flame, Heart, MessageCircle, Shield, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import { saveUserPreferences } from '../services/user-data.service';
import {
  PERSONALITY_CATALOG,
  type PersonalityStyle,
  type UserDataBundle,
} from '../types/mona';

interface MonaPageProps {
  uid: string;
  bundle: UserDataBundle;
  onUpdated: () => Promise<void>;
}

type SampleTopic = 'morning' | 'hydration' | 'workout';

const TOPIC_OPTIONS: { id: SampleTopic; label: string }[] = [
  { id: 'morning', label: 'Bom dia' },
  { id: 'hydration', label: 'Água' },
  { id: 'workout', label: 'Treino' },
];

const PERSONALITY_ICONS: Record<PersonalityStyle, React.ComponentType<{ className?: string }>> = {
  carinhosa: Heart,
  amiga: MessageCircle,
  treinadora: Shield,
  acida: Flame,
};

export const MonaPage: React.FC<MonaPageProps> = ({ uid, bundle, onUpdated }) => {
  const { preferences, profile } = bundle;
  const [savingId, setSavingId] = useState<PersonalityStyle | null>(null);
  const [topic, setTopic] = useState<SampleTopic>('morning');
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedMeta =
    PERSONALITY_CATALOG.find((item) => item.id === preferences.personality) ||
    PERSONALITY_CATALOG[1];

  const handleSelectPersonality = async (style: PersonalityStyle) => {
    setSavingId(style);
    setFeedback(null);
    try {
      await saveUserPreferences(uid, {
        ...preferences,
        personality: style,
      });
      await onUpdated();
      setFeedback(`Estilo ${PERSONALITY_CATALOG.find((p) => p.id === style)?.label || ''} aplicado.`);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Não foi possível atualizar o estilo.'
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Interactive Dialogue Preview Anchor */}
      <section className="rounded-3xl bg-[#F3ECF8] dark:bg-[#261630] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
              Voz e personalidade · Prévia interativa
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold">
              {selectedMeta.label}
            </h2>
          </div>

          <div
            role="group"
            aria-label="Tema da demonstração"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] self-start sm:self-auto"
          >
            {TOPIC_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTopic(opt.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  topic === opt.id
                    ? 'bg-[#5B2358] text-white dark:bg-[#D96B84] dark:text-[#19091B]'
                    : 'text-[#64506F] dark:text-[#B79FC9] hover:text-[#23112B] dark:hover:text-[#F6EFF9]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conversational Preview Bubble */}
        <div className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-[#64506F] dark:text-[#B79FC9]">
            <span className="font-semibold text-[#B3465F] dark:text-[#D96B84]">
              MONA para {profile.nickname}
            </span>
            <span>{selectedMeta.toneTag}</span>
          </div>
          <blockquote className="font-display text-xl sm:text-2xl text-[#23112B] dark:text-[#F6EFF9] leading-snug">
            “{selectedMeta.samples[topic]}”
          </blockquote>
        </div>

        {feedback && (
          <p role="status" className="text-xs font-medium text-[#5B2358] dark:text-[#E8D6F5]">
            {feedback}
          </p>
        )}
      </section>

      {/* 4 Personality Visual Cards */}
      <section aria-label="Escolher personalidade da MONA" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {PERSONALITY_CATALOG.map((item) => {
          const isSelected = preferences.personality === item.id;
          const isBusy = savingId === item.id;
          const Icon = PERSONALITY_ICONS[item.id];
          return (
            <button
              key={item.id}
              type="button"
              disabled={savingId !== null}
              onClick={() => void handleSelectPersonality(item.id)}
              className={`text-left rounded-3xl p-6 border transition-colors flex flex-col justify-between gap-5 cursor-pointer ${
                isSelected
                  ? 'bg-white dark:bg-[#1C1024] border-[#B3465F] dark:border-[#D96B84]'
                  : 'bg-white dark:bg-[#1C1024] border-[#E6DAEE] dark:border-[#3A2447] hover:border-[#B892D6]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#B3465F] text-white dark:bg-[#D96B84] dark:text-[#19091B]'
                          : 'bg-[#F3ECF8] dark:bg-[#261630] text-[#5B2358] dark:text-[#C9A7E8]'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-xl font-semibold">{item.label}</h3>
                      <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">{item.toneTag}</p>
                    </div>
                  </div>

                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3465F] dark:text-[#D96B84] shrink-0">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Ativa</span>
                    </span>
                  ) : (
                    <Sparkles className="w-4 h-4 text-[#B892D6] shrink-0" aria-hidden="true" />
                  )}
                </div>

                <p className="text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
                  “{item.sampleLine}”
                </p>
              </div>

              <div className="pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447] flex items-center justify-between text-xs font-medium">
                <span className="text-[#64506F] dark:text-[#B79FC9]">{item.shortDescription}</span>
                <span className="text-[#5B2358] dark:text-[#E8D6F5] whitespace-nowrap ml-3">
                  {isBusy ? 'Aplicando...' : isSelected ? 'Em uso' : 'Escolher'}
                </span>
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
};
