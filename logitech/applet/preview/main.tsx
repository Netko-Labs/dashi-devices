/**
 * Draws the applet on a recorded mouse, for a look or a screenshot; no bus and no mouse:
 * `bun run preview buttons|pointer|device|popover|<problem> [--light] [--seconds N]`.
 */

import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { metalHost, POPOVER_RADIUS } from '@dashios/sdk';
import { SHADOW, SPACE, setAppearanceSource, useColors, useSurface } from '@dashios/ui';
import { render, spawnNativeHost, View } from '@mirinjs/metal';
import { BusError } from '../src/bus.ts';
import { ChoiceStore } from '../src/choices.ts';
import { MouseStore } from '../src/store.ts';
import { FRAME, POPOVER, WINDOW } from '../src/ui/measures.ts';
import { MousePopover } from '../src/ui/popover.tsx';
import { ControlWindow, type TabId } from '../src/ui/window.tsx';
import { FakeDriver, MX_MASTER_3S } from '../test/fake.ts';

const TABS: readonly TabId[] = ['buttons', 'pointer', 'device'];
const MARGIN = 40;

const args = process.argv.slice(2);
const what = args[0] ?? 'buttons';
const isDark = !args.includes('--light');
const seconds = Number(args[args.indexOf('--seconds') + 1]) || 60;
setAppearanceSource({ subscribe: () => () => {}, isDark: () => isDark });

const hosts = { count: 3, current: 0, paired: [true, true, false] };
const driver = new FakeDriver({ ...MX_MASTER_3S, hiResScroll: true, hosts });
if (what === 'no-driver') driver.refusal = new BusError('', 'missing');
if (what === 'not-allowed') driver.refusal = new BusError('', 'denied');
if (what === 'other-app') driver.driver = 'other';
if (what === 'not-ready') driver.driver = 'none';
if (what === 'no-mouse') driver.mouse = null;
if (what === 'away') driver.mouse = { ...MX_MASTER_3S, online: false };

const store = new MouseStore(driver);
const choices = new ChoiceStore(join(tmpdir(), 'logitech-control-preview/choices.json'));
const isPopover = what === 'popover';

/** The popover in a frame like the one Dashi draws round it. */
function Stage() {
  const colors = useColors();
  const surface = useSurface();
  return (
    <View style={{ flex: 1, backgroundColor: surface.canvas, padding: MARGIN }}>
      <View
        style={{
          padding: FRAME,
          borderRadius: POPOVER_RADIUS,
          backgroundColor: colors.menu,
          borderWidth: SPACE.px,
          borderColor: colors.menuEdge,
          shadow: SHADOW.xl,
        }}
      >
        <View style={{ width: POPOVER.width, height: POPOVER.height }}>
          <MousePopover store={store} onOpen={() => {}} />
        </View>
      </View>
    </View>
  );
}

const around = 2 * (MARGIN + FRAME + SPACE.px);
const size = isPopover
  ? { width: POPOVER.width + around, height: POPOVER.height + around }
  : { width: WINDOW.width, height: WINDOW.height };
const host = spawnNativeHost(metalHost(), {
  title: 'Logitech Control preview',
  appId: 'dev.netko.logitech-control.preview',
  titleBar: 'unified',
  ...size,
});
const start = TABS.find((tab) => tab === what) ?? 'buttons';
const root = render(
  isPopover ? <Stage /> : <ControlWindow store={store} choices={choices} start={start} />,
  host,
);
const end = (): void => {
  root.unmount();
  process.exit(0);
};
host.onClose(end);
setTimeout(() => {
  host.close();
  end();
}, seconds * 1000);
