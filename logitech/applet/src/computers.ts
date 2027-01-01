import type { Mouse } from '@dashios/sdk/mice';

export interface Computer {
  /** As `SwitchHost` counts them, from 0. */
  host: number;
  isHere: boolean;
  /** Whether the mouse can go there; one it can't tell about may be tried. */
  isReachable: boolean;
  words: string;
}

export function computersOf(mouse: Mouse): Computer[] {
  const { hosts } = mouse;
  if (!hosts) return [];
  return Array.from({ length: hosts.count }, (_, host) => {
    const isHere = host === hosts.current;
    const isPaired = hosts.paired[host] ?? null;
    if (isHere) return { host, isHere, isReachable: false, words: 'The mouse is here' };
    if (isPaired === null) return { host, isHere, isReachable: true, words: 'May be paired' };
    const words = isPaired ? 'Paired' : 'Nothing paired yet';
    return { host, isHere, isReachable: isPaired, words };
  });
}
