import { useEffect, useSyncExternalStore } from 'react';
import type { MouseStore } from '../store.ts';
import type { MouseState } from '../types.ts';

/** The mouse, asked about often for as long as this is on screen. */
export function useMouse(store: MouseStore): MouseState {
  useEffect(() => store.watch(), [store]);
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
