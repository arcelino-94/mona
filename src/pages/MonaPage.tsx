import { Check, Lock, Sparkles } from 'lucide-react';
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

export const MonaPage: React.FC<MonaPageProps> = ({ uid, bundle, onUpdated }) => {
  const { preferences } = bundle;
  const [savingId, setSavingId] = useState<PersonalityStyle | null>(null);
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
      setFeedback('Estilo de comunicação da MONA salvo no Firestore.');
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Não foi possível salvar a personalidade.'
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
          <Lock className="w-3.5 h-3.5 text-[#C25970] dark:text-[#D96B84]" aria-hidden="true" />
          <span>Fase 1 (Fundação) · Integração de IA e chave Gemini pertencem à Fase 2</span>
        </div>

        <h2 className="font-display text-3xl font-semibold tracking-tight [text-wrap:balance]">
          Personalidade da MONA
        </h2>

        <p className="text-sm sm:text-base text-[#64506F] dark:text-[#B79FC9] max-w-2xl leading-relaxed">
          O chat conversacional com a Gemini API individual será habilitado somente após a validação desta Fase 1 e implementação do backend seguro. Você já pode escolher abaixo como a MONA deve se comunicar com você — sua escolha é persistida imediatamente no Firestore.
        </p>
      </section>

      {/* Explicitly Labeled Demonstration Card */}
      <section
        aria-label="Demonstração de exemplo do estilo selecionado"
        className="rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] border border-[#E6DAEE] dark:border-[#3A2447] p-6 space-y-3"
      >
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs font-semibold text-[#5B2358] dark:text-[#E8D6F5]">
            Exemplo ilustrativo de tom · Estilo selecionado: {selectedMeta.label}
          </p>
          <span className="text-xs text-[#64506F] dark:text-[#B79FC9]">
            Texto de demonstração estático (sem chamada de IA)
          </span>
        </div>
        <blockquote className="font-display text-xl sm:text-2xl text-[#23112B] dark:text-[#F6EFF9] leading-snug">
          “{selectedMeta.sampleLine}”
        </blockquote>
        <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
          {selectedMeta.shortDescription} A personalidade nunca altera cálculos nutricionais ou limites de segurança.
        </p>
      </section>

      {feedback && (
        <p role="status" className="text-sm font-medium text-[#5B2358] dark:text-[#C9A7E8]">
          {feedback}
        </p>
      )}

      {/* 4 Personality Options */}
      <section aria-label="Escolher estilo da MONA" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {PERSONALITY_CATALOG.map((item) => {
          const isSelected = preferences.personality === item.id;
          const isBusy = savingId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={savingId !== null}
              onClick={() => void handleSelectPersonality(item.id)}
              className={`text-left rounded-2xl p-6 border transition-colors flex flex-col justify-between gap-4 cursor-pointer ${
                isSelected
                  ? 'bg-white dark:bg-[#1C1024] border-[#C25970] dark:border-[#D96B84]'
                  : 'bg-white dark:bg-[#1C1024] border-[#E6DAEE] dark:border-[#3A2447] hover:border-[#B892D6]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold">{item.label}</h3>
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C25970] dark:text-[#D96B84]">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Ativo</span>
                    </span>
                  ) : (
                    <Sparkles className="w-4 h-4 text-[#B892D6]" aria-hidden="true" />
                  )}
                </div>
                <p className="text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
                  {item.shortDescription}
                </p>
              </div>
              <p className="text-xs font-medium text-[#5B2358] dark:text-[#C9A7E8]">
                {isBusy
                  ? 'Salvando no Firestore...'
                  : isSelected
                    ? 'Selecionado atualmente'
                    : 'Selecionar este estilo'}
              </p>
            </button>
          );
        })}
      </section>
    </div>
  );
};
