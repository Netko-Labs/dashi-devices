import { useState } from 'react';

/** A slider's value: the pointer's while it drags, the mouse's own again once `hold(null)`. */
export function useHeld(value: number): [number, (held: number | null) => void] {
  const [held, hold] = useState<number | null>(null);
  return [held ?? value, hold];
}
