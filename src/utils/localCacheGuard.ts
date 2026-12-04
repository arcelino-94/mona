export const DEVICE_THEME_STORAGE_KEY = 'mona:device:theme';
export const LAST_UID_STORAGE_KEY = 'mona:session:last_uid';
export const USER_DATA_PREFIX = 'mona:user:';
export const DRAFT_DATA_PREFIX = 'mona:draft:';

export interface StorageLike {
  length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function shouldWipeForUserChange(previousUid: string | null, nextUid: string | null): boolean {
  if (!previousUid) {
    return false;
  }
  return previousUid !== nextUid;
}

export function clearUserScopedStorage(storage: StorageLike | null | undefined): string[] {
  if (!storage) return [];
  const keysToRemove: string[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (!key) continue;
    if (
      key.startsWith(USER_DATA_PREFIX) ||
      key.startsWith(DRAFT_DATA_PREFIX) ||
      key === LAST_UID_STORAGE_KEY ||
      key.startsWith('firebase:authUser:')
    ) {
      keysToRemove.push(key);
    }
  }
  for (const key of keysToRemove) {
    storage.removeItem(key);
  }
  return keysToRemove;
}

export function recordActiveUidMarker(
  storage: StorageLike | null | undefined,
  uid: string
): boolean {
  if (!storage) return false;
  const previousUid = storage.getItem(LAST_UID_STORAGE_KEY);
  const changed = shouldWipeForUserChange(previousUid, uid);
  if (changed) {
    clearUserScopedStorage(storage);
  }
  storage.setItem(LAST_UID_STORAGE_KEY, uid);
  return changed;
}

export function getLastKnownUid(storage: StorageLike | null | undefined): string | null {
  if (!storage) return null;
  return storage.getItem(LAST_UID_STORAGE_KEY);
}
