import { type BusctlRunner, runBusctl } from './bus.ts';
import type { ChoiceStore } from './choices.ts';
import type { MouseStore } from './store.ts';
import { APP_NAME, mouseName } from './words.ts';

export const LOW_PERCENT = 10;
/** A battery's reading wavers, so it has to climb this far before it can be low again. */
const RECOVERED_PERCENT = 15;

const NOTIFICATIONS = 'org.freedesktop.Notifications';
const DEFAULT_TIMEOUT = '-1';

export type Notify = (title: string, body: string) => Promise<void>;

export const notifyWith =
  (run: BusctlRunner = runBusctl): Notify =>
  async (title, body) => {
    const target = [NOTIFICATIONS, '/org/freedesktop/Notifications', NOTIFICATIONS, 'Notify'];
    const noActionsNorHints = ['0', '0'];
    const words = [APP_NAME, '0', '', title, body, ...noActionsNorHints, DEFAULT_TIMEOUT];
    const { code, stderr } = await run(['--user', 'call', ...target, 'susssasa{sv}i', ...words]);
    if (code !== 0) console.error(`${APP_NAME}: the notification wasn’t shown: ${stderr.trim()}`);
  };

/** Says once per discharge that the battery is down to 10%; returns what stops it. */
export function watchBattery(
  store: Pick<MouseStore, 'subscribe' | 'getSnapshot'>,
  choices: Pick<ChoiceStore, 'getSnapshot'>,
  notify: Notify = notifyWith(),
): () => void {
  let isTold = false;
  const look = (): void => {
    const { mouse } = store.getSnapshot();
    const percent = mouse?.battery?.percent;
    if (!mouse || typeof percent !== 'number') return;
    if (mouse.battery?.charging || percent >= RECOVERED_PERCENT) isTold = false;
    else if (percent <= LOW_PERCENT && !isTold && choices.getSnapshot().isLowBatteryTold) {
      isTold = true;
      void notify(`${mouseName(mouse)} is down to ${percent}%`, 'Charge it soon.');
    }
  };
  look();
  return store.subscribe(look);
}
