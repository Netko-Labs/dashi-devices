import { appearance, defineApplet, metalHost } from '@dashios/sdk';
import { setAppearanceSource } from '@dashios/ui';
import { type NativeHostTransport, render, spawnNativeHost } from '@mirinjs/metal';
import { ChoiceStore } from './choices.ts';
import { Driver } from './driver.ts';
import { watchBattery } from './low-battery.ts';
import { MouseStore } from './store.ts';
import { MOUSE } from './ui/glyphs.ts';
import { POPOVER, WINDOW } from './ui/measures.ts';
import { MousePopover } from './ui/popover.tsx';
import { ControlWindow } from './ui/window.tsx';
import { APP_NAME, tooltipOf } from './words.ts';

const source = appearance();
setAppearanceSource({ subscribe: source.subscribe, isDark: source.isDark });

const store = new MouseStore(new Driver());
const choices = new ChoiceStore();
let window: NativeHostTransport | null = null;

function openWindow(): void {
  if (window) return;
  const host = spawnNativeHost(metalHost(), {
    title: APP_NAME,
    appId: 'dev.netko.logitech-control',
    width: WINDOW.width,
    height: WINDOW.height,
    minWidth: WINDOW.width,
    minHeight: WINDOW.height,
    titleBar: 'unified',
  });
  const root = render(<ControlWindow store={store} choices={choices} />, host);
  window = host;
  host.onClose(() => {
    root.unmount();
    window = null;
  });
}

interface ItemState {
  tooltip: string;
}

const applet = defineApplet<ItemState>({
  initial: { tooltip: APP_NAME },
  glyph: MOUSE,
  tooltip: ({ tooltip }) => tooltip,
  menu: [{ id: 'open', label: `Open ${APP_NAME}…` }],
  onSelect: openWindow,
  popover: {
    width: POPOVER.width,
    height: POPOVER.height,
    component: ({ close }) => (
      <MousePopover
        store={store}
        onOpen={() => {
          close();
          openWindow();
        }}
      />
    ),
  },
  start: (handle) => {
    const stops = [
      store.subscribe(() => {
        const tooltip = tooltipOf(store.getSnapshot());
        if (tooltip !== handle.state.tooltip) handle.set({ tooltip });
      }),
      watchBattery(store, choices),
      store.start(),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  },
});

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    window?.close();
    applet.stop();
    process.exit(0);
  });
}
