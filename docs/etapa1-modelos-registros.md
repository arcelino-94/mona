# MONA — Etapa 1: Modelagem de Registros e Arquitetura das Subcoleções Firestore

## 1. Escopo desta Etapa

Esta documentação registra as decisões arquiteturais e os modelos de dados da **Etapa 1** da camada de registros da **MONA** (*Monitoramento Organizado de Nutrição e Atividade*), mantendo integralmente:

- **Plano Firebase Spark (gratuito)**, sem dependência de Blaze, cartão ou Storage pago.
- **Compatibilidade retroativa** com os documentos da Fase 1 (`/users/{uid}`, `profile/main`, `healthProfile/main` e `preferences/main`).
- **Ausência intencional de integrações da Etapa 2+**: sem backend Cloudflare Workers, sem chamadas à Gemini API e sem botão/fluxo de UI **Adicionar** nesta etapa.

---

## 2. Decisões Arquiteturais

### 2.1 Subcoleções separadas por domínio vs. coleção única polimórfica

Todos os registros cronológicos residem em **6 subcoleções dedicadas** sob `/users/{userId}`:

- `/users/{userId}/nutritionLogs/{entryId}`
- `/users/{userId}/hydrationLogs/{entryId}`
- `/users/{userId}/activityLogs/{entryId}`
- `/users/{userId}/sleepLogs/{entryId}`
- `/users/{userId}/moodLogs/{entryId}`
- `/users/{userId}/bodyMetricLogs/{entryId}`

**Por que subcoleções dedicadas?**

1. **Validação estrita no `firestore.rules`**: Cada subcoleção possui sua função `isValid<Entity>(data, userId)` com chaves obrigatórias, `hasOnly`, faixas numéricas específicas (`amountMl`, `quality` 1–5, `weightKg`, `durationMinutes`) e enums próprios, evitando documentos genéricos com dezenas de campos opcionais frouxos.
2. **Economia de leitura no plano Spark**: Consultas para o card de hidratação do dia, histórico de sono ou gráfico de peso leem apenas os documentos daquela subcoleção específica, reduzindo consumo de leituras diárias e evitando índices redundantes sobre discriminadores de tipo.
3. **Evolução independente**: Cada módulo (Nutrição, Hidratação, Atividade, Sono, Humor e Peso/Medidas) pode paginar por `dateKey` e `limit(...)` sem carregar registros de outros domínios.

### 2.2 Compatibilidade com a Fase 1

Os documentos existentes da Fase 1 permanecem inalterados:

- `/users/{userId}` (`UserAccount`)
- `/users/{userId}/profile/main` (`UserProfile`, incluindo `currentWeightKg` e `dailyWaterGoalMl` como fotografia rápida de metas/estado atual)
- `/users/{userId}/healthProfile/main` (`HealthProfile`)
- `/users/{userId}/preferences/main` (`UserPreferences`)

O histórico cronológico em `bodyMetricLogs` complementa `UserProfile.currentWeightKg` sem quebrar leituras ou regras existentes.

### 2.3 Transparência sobre estimativas (sem falsa precisão)

Em registros de **Nutrição** (`NutritionLog`) e **Atividade Física** (`ActivityLog`):

- Campos de energia/macronutrientes (`estimatedCaloriesKcal`, `estimatedProteinG`, `estimatedCarbsG`, `estimatedFatG`, `estimatedCaloriesBurned`) são **opcionais**.
- O campo booleano obrigatório `isEstimate` identifica explicitamente quando o valor é aproximado.
- Em `NutritionLog`, o campo obrigatório `estimationBasis` (`not_calculated | user_reported | visual_estimate | textual_estimate`) preserva a origem da estimativa para que a interface futura nunca apresente cálculos aproximados como medição laboratorial exata.

### 2.4 Processamento efêmero de mídia (zero persistência de arquivos)

Para respeitar privacidade e o limite gratuito do Firebase Spark:

- Nenhum registro armazena `photoUrl`, `audioUrl`, base64 ou referência a buckets de Storage.
- O campo `inputMethod` (`manual | text_ai | photo_ephemeral | audio_ephemeral | mixed_ephemeral`) registra apenas a modalidade de entrada para rastreabilidade futura (por exemplo, quando o fluxo **Adicionar** interpretar foto/áudio de forma efêmera em etapas posteriores), sem guardar a mídia original.

### 2.5 Estratégia de consultas, paginação e índices (Spark)

- As regras de listagem (`allow list`) exigem:
  `isValidId(userId) && isOwner(userId) && resource.data.ownerUid == request.auth.uid`
- Portanto, toda consulta `getDocs`/`onSnapshot` no cliente inclui obrigatoriamente `where('ownerUid', '==', uid)`, além de filtros por `dateKey` (`YYYY-MM-DD`) e `limit(...)` limitado para conter leituras no plano Spark.
- Consultas combinando `where('ownerUid', '==', uid)` + `orderBy('dateKey', 'desc')` ou filtros de intervalo têm os índices compostos declarados em `/firestore.indexes.json` (ver seção de limitações para provisionamento dos índices via Firebase CLI / console quando aplicável).

---

## 3. Modelos de Dados

### Campos comuns a todos os registros cronológicos

| Campo | Tipo | Obrigatório | Regras / Limites |
| :--- | :--- | :--- | :--- |
| `ownerUid` | `string` | Sim (imutável) | `^[a-zA-Z0-9_-]+$`, `1..128`, igual a `userId` e `request.auth.uid` |
| `dateKey` | `string` | Sim | Formato `YYYY-MM-DD` (10 chars) |
| `inputMethod` | `string` | Sim | `'manual' \| 'text_ai' \| 'photo_ephemeral' \| 'audio_ephemeral' \| 'mixed_ephemeral'` |
| `notes` | `string` | Sim | `0..600` caracteres |
| `createdAt` | `timestamp` | Sim (imutável) | Igual a `request.time` na criação |
| `updatedAt` | `timestamp` | Sim | Igual a `request.time` na criação e em toda atualização |

### 3.1 `NutritionLog` — `/users/{userId}/nutritionLogs/{entryId}`

- `timeHHMM`: `string` (`HH:MM`, 5 chars)
- `mealType`: `'breakfast' | 'lunch' | 'dinner' | 'snack' | 'other'`
- `summary`: `string` (`1..200` chars)
- `items`: `string[]` (`0..20` itens, cada item `<= 120` chars)
- `estimatedCaloriesKcal`: `number?` (`0..10000`)
- `estimatedProteinG`: `number?` (`0..1000`)
- `estimatedCarbsG`: `number?` (`0..1500`)
- `estimatedFatG`: `number?` (`0..1000`)
- `isEstimate`: `boolean`
- `estimationBasis`: `'not_calculated' | 'user_reported' | 'visual_estimate' | 'textual_estimate'`

### 3.2 `HydrationLog` — `/users/{userId}/hydrationLogs/{entryId}`

- `timeHHMM`: `string` (`HH:MM`, 5 chars)
- `amountMl`: `integer` (`10..5000`)
- `beverageType`: `'water' | 'tea' | 'coffee' | 'electrolyte' | 'other'`

### 3.3 `ActivityLog` — `/users/{userId}/activityLogs/{entryId}`

- `timeHHMM`: `string` (`HH:MM`, 5 chars)
- `activityName`: `string` (`1..100` chars)
- `category`: `'strength' | 'cardio' | 'mobility' | 'sports' | 'walk' | 'other'`
- `durationMinutes`: `integer` (`1..1440`)
- `intensity`: `'light' | 'moderate' | 'vigorous'`
- `estimatedCaloriesBurned`: `number?` (`0..8000`)
- `isEstimate`: `boolean`

### 3.4 `SleepLog` — `/users/{userId}/sleepLogs/{entryId}`

- `dateKey`: `string` (`YYYY-MM-DD`, data de referência do despertar)
- `bedTime`: `string` (`HH:MM`, 5 chars)
- `wakeTime`: `string` (`HH:MM`, 5 chars)
- `durationMinutes`: `integer` (`0..1440`)
- `quality`: `integer` (`1..5`)
- `awakeningsCount`: `integer?` (`0..30`)

### 3.5 `MoodLog` — `/users/{userId}/moodLogs/{entryId}`

- `timeHHMM`: `string` (`HH:MM`, 5 chars)
- `moodScore`: `integer` (`1..5`)
- `energyScore`: `integer?` (`1..5`)
- `stressScore`: `integer?` (`1..5`)
- `tags`: `string[]` (`0..8` tags, cada tag `<= 120` chars)

### 3.6 `BodyMetricLog` — `/users/{userId}/bodyMetricLogs/{entryId}`

- `timeHHMM`: `string` (`HH:MM`, 5 chars)
- `weightKg`: `number?` (`20..400`)
- `waistCm`: `number?` (`30..250`)
- `hipCm`: `number?` (`40..250`)
- `chestCm`: `number?` (`40..250`)
- `armCm`: `number?` (`10..100`)
- `thighCm`: `number?` (`20..150`)
- `bodyFatPercent`: `number?` (`2..75`)
- **Invariante obrigatório**: ao menos uma métrica corporal acima deve estar presente no documento.
