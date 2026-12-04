import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearUserScopedStorage,
  DEVICE_THEME_STORAGE_KEY,
  LAST_UID_STORAGE_KEY,
  recordActiveUidMarker,
  shouldWipeForUserChange,
  type StorageLike,
} from './localCacheGuard';
import {
  parseCommaList,
  profileFormSchema,
  sanitizeText,
  LIMITS,
} from './validation';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

test('shouldWipeForUserChange detecta troca de usuário e logout corretamente', () => {
  assert.equal(shouldWipeForUserChange(null, 'uid_1'), false);
  assert.equal(shouldWipeForUserChange('uid_1', 'uid_1'), false);
  assert.equal(shouldWipeForUserChange('uid_1', 'uid_2'), true);
  assert.equal(shouldWipeForUserChange('uid_1', null), true);
});

test('clearUserScopedStorage remove dados privados e preserva tema do dispositivo', () => {
  const storage = createMemoryStorage({
    [DEVICE_THEME_STORAGE_KEY]: 'dark',
    [LAST_UID_STORAGE_KEY]: 'uid_alice',
    'mona:user:uid_alice:profile': '{"nickname":"Alice"}',
    'mona:draft:onboarding': 'rascunho',
  });

  const removed = clearUserScopedStorage(storage);
  assert.equal(removed.length, 3);
  assert.equal(storage.getItem(DEVICE_THEME_STORAGE_KEY), 'dark');
  assert.equal(storage.getItem('mona:user:uid_alice:profile'), null);
  assert.equal(storage.getItem('mona:draft:onboarding'), null);
  assert.equal(storage.getItem(LAST_UID_STORAGE_KEY), null);
});

test('recordActiveUidMarker limpa dados anteriores automaticamente ao trocar de usuário', () => {
  const storage = createMemoryStorage({
    [LAST_UID_STORAGE_KEY]: 'uid_alice',
    'mona:user:uid_alice:health': 'privado',
  });

  const wiped = recordActiveUidMarker(storage, 'uid_bob');
  assert.equal(wiped, true);
  assert.equal(storage.getItem('mona:user:uid_alice:health'), null);
  assert.equal(storage.getItem(LAST_UID_STORAGE_KEY), 'uid_bob');
});

test('sanitizeText e parseCommaList aplicam limites do blueprint e deduplicação', () => {
  const longText = 'a'.repeat(LIMITS.NICKNAME_MAX + 25);
  assert.equal(sanitizeText(longText, LIMITS.NICKNAME_MAX).length, LIMITS.NICKNAME_MAX);

  const list = parseCommaList(' Glúten , lactose, glúten , , Amendoim ', 20);
  assert.deepEqual(list, ['Glúten', 'lactose', 'Amendoim']);
});

test('profileFormSchema rejeita metas de água inválidas e horários malformados', () => {
  const invalid = profileFormSchema.safeParse({
    nickname: 'Mona',
    biologicalSex: 'not_informed',
    goals: ['melhora_sono'],
    workRoutine: 'mixed',
    wakeTimeHabitual: '25:99',
    dailyWaterGoalMl: 100,
    dietaryRestrictions: [],
    allergies: [],
  });
  assert.equal(invalid.success, false);
});
