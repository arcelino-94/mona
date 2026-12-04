# MONA — Especificação de Segurança do Firestore (Fase 1)

## 1. Invariantes de Dados

1. **Isolamento Total por UID**: Nenhum usuário autenticado pode ler, listar, criar, atualizar ou excluir qualquer documento fora do seu próprio caminho `/users/{request.auth.uid}/**`.
2. **E-mail Verificado Obrigatório**: Todas as operações exigem `request.auth != null && request.auth.token.email_verified == true`.
3. **Bloqueio de Listagem Global**: A coleção raiz `/users` e as subcoleções singleton (`profile`, `healthProfile`, `preferences`) não permitem `list`, bloqueando enumeração de usuários ou varredura de documentos.
4. **Identidade Imutável e Vinculada ao Token**: `uid` (em `/users/{userId}`) e `ownerUid` (nas subcoleções) devem corresponder exatamente a `request.auth.uid` na criação e jamais podem ser alterados em atualizações.
5. **Integridade Temporal via Servidor**: `createdAt` e `updatedAt` devem ser iguais a `request.time` na criação; `createdAt` é imutável e `updatedAt == request.time` em toda atualização.
6. **Bloqueio de Campos Fantasmas e Privilégios**: `keys().hasAll(...)` + `keys().hasOnly(...)` na criação e `affectedKeys().hasOnly(...)` nas ações de atualização impedem injeção de campos não autorizados (como `isAdmin`, `role`, `plan`).
7. **Limites Volumétricos**: Todas as strings e arrays possuem validação estrita de tipo e `.size()` máximo para evitar exaustão de armazenamento/cota.
8. **IDs Seguros**: Variáveis de caminho (`userId`, `docId`) são validadas com regex `^[a-zA-Z0-9_-]+$` e tamanho $\le 128$, e subcoleções singleton restringem `docId == 'main'`.

## 2. "Dirty Dozen" — 12 Payloads Adversariais de Teste

1. **Leitura não autenticada**: `getDoc(/users/alice)` sem login → `PERMISSION_DENIED`.
2. **Listagem global de usuários**: `getDocs(/users)` autenticado como Alice → `PERMISSION_DENIED`.
3. **Acesso cruzado de leitura**: Bob autenticado tenta `getDoc(/users/alice/healthProfile/main)` → `PERMISSION_DENIED`.
4. **Acesso cruzado de escrita/alteração**: Bob autenticado tenta `setDoc` ou `updateDoc` em `/users/alice/profile/main` → `PERMISSION_DENIED`.
5. **Spoofing de `ownerUid`**: Bob cria `/users/bob/profile/main` com `ownerUid: 'alice'` → `PERMISSION_DENIED`.
6. **E-mail não verificado**: Usuário autenticado com `email_verified: false` tenta criar `/users/charlie` → `PERMISSION_DENIED`.
7. **Campo fantasma / escalação de privilégio (Shadow Field)**: Alice tenta criar `/users/alice` adicionando `role: 'admin'` ou `isAdmin: true` → `PERMISSION_DENIED`.
8. **Falsificação de timestamp do cliente**: Alice tenta criar `/users/alice/preferences/main` com `createdAt: new Date('2020-01-01')` em vez de `serverTimestamp()` → `PERMISSION_DENIED`.
9. **Alteração de campo imutável (`createdAt` / `ownerUid`)**: Alice tenta atualizar `/users/alice/profile/main` modificando `createdAt` ou `ownerUid` → `PERMISSION_DENIED`.
10. **Envenenamento de valor (`Value Poisoning`)**: Alice envia `personality: 'hacker'` ou `nickname` com 500 caracteres ou `dailyWaterGoalMl: -50` → `PERMISSION_DENIED`.
11. **Envenenamento de ID de documento / subcoleção**: Alice tenta criar `/users/alice/profile/extra_doc` em vez de `main` → `PERMISSION_DENIED`.
12. **Injeção de array sem limite / tipo inválido**: Alice tenta gravar `conditions: [123, 456]` ou array com mais de 25 itens em `healthProfile/main` → `PERMISSION_DENIED`.
