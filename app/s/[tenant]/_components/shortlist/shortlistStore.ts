import { MAX_REQUEST_PROFILES } from '@/lib/data/requests/requestTypes';

export const NO_PROFILES: string[] = [];

// useSyncExternalStore needs the same array back until something changes
const cache = new Map<string, string[]>();
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

const read = (key: string) => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(stored)) return NO_PROFILES;

    return [...new Set(stored.filter((id) => typeof id === 'string'))].slice(
      0,
      MAX_REQUEST_PROFILES,
    );
  } catch {
    return NO_PROFILES;
  }
};

export const getShortlist = (key: string) => {
  let profileIds = cache.get(key);
  if (!profileIds) {
    profileIds = read(key);
    cache.set(key, profileIds);
  }

  return profileIds;
};

export const setShortlist = (key: string, profileIds: string[]) => {
  cache.set(key, profileIds);

  try {
    localStorage.setItem(key, JSON.stringify(profileIds));
  } catch {
    // storage is blocked or full: the shortlist lasts until the page is closed
  }

  notify();
};

export const subscribeToShortlist = (listener: () => void) => {
  listeners.add(listener);

  // fires when another tab changes it
  const onStorage = (event: StorageEvent) => {
    if (event.key === null) {
      cache.clear();
    } else {
      cache.delete(event.key);
    }
    listener();
  };
  window.addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
};
