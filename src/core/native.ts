import { Capacitor, registerPlugin } from '@capacitor/core';

/** Eigenes kleines Plugin: Android heftet die App an, iOS meldet den Status des Geführten Zugriffs. */
interface KidLockPlugin {
  lock(options: { volumeCap: number; lockVolume: boolean }): Promise<void>;
  unlock(): Promise<void>;
  status(): Promise<{ locked: boolean }>;
  openSecuritySettings(): Promise<void>;
  vibrate(): Promise<void>;
}

export const platform = Capacitor.getPlatform() as 'android' | 'ios' | 'web';
const plugin = registerPlugin<KidLockPlugin>('KidLock');
const native = Capacitor.isNativePlatform();

async function quietly<T>(call: () => Promise<T>, fallback: T): Promise<T> {
  if (!native) return fallback;
  try {
    return await call();
  } catch {
    return fallback;
  }
}

export const kidLock = {
  lock: (volumeCap: number, lockVolume: boolean) => quietly(() => plugin.lock({ volumeCap, lockVolume }), undefined),
  unlock: () => quietly(() => plugin.unlock(), undefined),
  isLocked: async () => (await quietly(() => plugin.status(), { locked: false })).locked,
  openSecuritySettings: () => quietly(() => plugin.openSecuritySettings(), undefined),
  vibrate: () => quietly(() => plugin.vibrate(), undefined),
};
