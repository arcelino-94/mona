# MONA — Especificação de Segurança do Firestore (Fase 1 + Etapa 1 de Registros)

## 1. Invariantes de Dados

1. **Isolamento Total por UID**: Nenhum usuário autenticado pode ler, listar, criar, atualizar ou excluir qualquer documento fora do seu próprio caminho `/users/{request.auth.uid}/**`.
2. **E-mail Verificado Obrigatório**: Todas as operações exigem `request.auth != null && request.auth.token.email_verified == true`.
3. **Bloqueio de Listagem Global e Listagem Segura nas Subcoleções de Registros**:
   - A coleção raiz `/users` e as subcoleções singleton (`profile`, `healthProfile`, `preferences`) bloqueiam `allow list: if false`.
   - As 6 subcoleções cronológicas (`nutritionLogs`, `hydrationLogs`, `activityLogs`, `sleepLogs`, `moodLogs`, `bodyMetricLogs`) permitem `list` exclusivamente quando `isValidId(userId) && isOwner(userId) && resource.data.ownerUid == request.auth.uid`, sem `get()` ou `exists()` dentro de `allow list` (evitando explosão de leituras O(n)) e forçando o cliente a consultar explicitamente com `where('ownerUid', '==', uid)`.
4. **Identidade Imutável e Vinculada ao Token**: `uid` (em `/users/{userId}`) e `ownerUid` (em todas as subcoleções singleton e cronológicas) devem corresponder exatamente a `request.auth.uid` e `userId` na criação e jamais podem ser alterados em atualizações.
5. **Integridade Temporal via Servidor**: `createdAt` e `updatedAt` devem ser iguais a `request.time` na criação; `createdAt` é imutável e `updatedAt == request.time` em toda atualização.
6. **Bloqueio de Campos Fantasmas e Privilégios**: `keys().hasAll(...)` + `keys().hasOnly(...)` na criação e `affectedKeys().hasOnly(...)` nas atualizações impedem injeção de campos não autorizados (como `isAdmin`, `role`, `plan`, `photoUrl`, `audioUrl`).
7. **Limites Volumétricos e Faixas Domínio-Específicas**: Todas as strings, arrays e medidas numéricas possuem validação estrita de tipo, `.size()` máximo e intervalos válidos (ex.: `amountMl` 10–5000, `durationMinutes` 1–1440, `quality` 1–5, `weightKg` 20–400), além da exigência de ao menos uma medida presente em `bodyMetricLogs`.
8. **Integridade Referencial com Pai (`existsAfter`)**: Nenhuma subcoleção singleton ou registro cronológico pode ser criado sem que `/users/{userId}` exista antes ou na mesma operação atômica (`existsAfter`).
9. **IDs Seguros**: Variáveis de caminho (`userId`, `docId`, `entryId`) são validadas com regex `^[a-zA-Z0-9_-]+$` e tamanho `1..128` em operações de documento único (`get`, `create`, `update`, `delete`), e subcoleções singleton restringem `docId == 'main'`.

## 2. "Dirty Dozen+" — Payloads Adversariais e Isolamento das Subcoleções

1. **Leitura não autenticada**: `getDoc(/users/alice)` ou `getDoc(/users/alice/nutritionLogs/n1)` sem login → `PERMISSION_DENIED`.
2. **Listagem global ou listagem cruzada**: `getDocs(/users)` como Alice, ou `getDocs(query(collection(/users/alice/nutritionLogs), where('ownerUid', '==', 'alice')))` autenticado como Bob → `PERMISSION_DENIED`.
3. **Listagem sem filtro `ownerUid` (Query Trust Test)**: Alice tenta `getDocs(collection(/users/alice/hydrationLogs))` sem `where('ownerUid', '==', 'alice')` → `PERMISSION_DENIED` (a regra avalia `resource.data.ownerUid == request.auth.uid`).
4. **Acesso cruzado de escrita/alteração/exclusão em registros**: Bob autenticado tenta `setDoc`, `updateDoc` ou `deleteDoc` em `/users/alice/nutritionLogs/n1` (ou qualquer subcoleção cronológica de Alice) → `PERMISSION_DENIED`.
5. **Spoofing de `ownerUid`**: Bob cria `/users/bob/activityLogs/a1` com `ownerUid: 'alice'` → `PERMISSION_DENIED`.
6. **Registro órfão sem documento raiz `/users/{uid}`**: Usuário autenticado tenta criar `/users/bob/hydrationLogs/h1` antes de `/users/bob` existir → `PERMISSION_DENIED`.
7. **E-mail não verificado**: Usuário autenticado com `email_verified: false` tenta criar `/users/charlie` ou `/users/charlie/moodLogs/m1` → `PERMISSION_DENIED`.
8. **Campo fantasma / mídia não autorizada (Shadow Field)**: Alice tenta criar `/users/alice/nutritionLogs/n1` com `isAdmin: true` ou `photoUrl: 'https://...'` → `PERMISSION_DENIED`.
9. **Falsificação de timestamp do cliente**: Alice tenta criar `/users/alice/sleepLogs/s1` com `createdAt: new Date('2020-01-01')` em vez de `serverTimestamp()` → `PERMISSION_DENIED`.
10. **Alteração de campo imutável (`createdAt` / `ownerUid`) em update**: Alice tenta atualizar `/users/alice/moodLogs/m1` alterando `createdAt` ou `ownerUid` → `PERMISSION_DENIED`.
11. **Envenenamento de valor e faixas numéricas (`Value Poisoning`)**:
    - `hydrationLogs`: `amountMl: 99999` ou `amountMl: 100.5` (não inteiro) → `PERMISSION_DENIED`.
    - `sleepLogs`: `quality: 6` ou `bedTime: '25:99'` → `PERMISSION_DENIED`.
    - `bodyMetricLogs`: documento sem nenhuma métrica corporal presente ou `weightKg: 5` → `PERMISSION_DENIED`.
    - `nutritionLogs`: `dateKey: '2026-13-40'` ou `items` com mais de 20 itens → `PERMISSION_DENIED`.
12. **Envenenamento de ID de caminho (`entryId` / `docId`)**: Alice tenta criar `/users/alice/profile/extra_doc` ou `/users/alice/hydrationLogs/id$invalido` → `PERMISSION_DENIED`.
