import { GlyphButton, MORE, Segmented, SPACE, useColors } from '@dashios/ui';
import { Svg, View } from '@mirinjs/metal';
import type { ReactNode } from 'react';
import { computersOf } from '../computers.ts';
import { flickOf, WHEEL_MODES, wheelMode, wheelSettings } from '../pointer.ts';
import type { MouseStore } from '../store.ts';
import type { MouseState } from '../types.ts';
import { APP_NAME, batteryWords, mouseName, problemWords } from '../words.ts';
import { ComputerPicker } from './computer-picker.tsx';
import { MOUSE } from './glyphs.ts';
import { POPOVER } from './measures.ts';
import { Presets } from './presets.tsx';
import { useMouse } from './use-mouse.ts';
import { Hint, Words } from './words.tsx';

function Header({ state, onOpen }: { state: MouseState; onOpen: () => void }) {
  const colors = useColors();
  const { mouse, problem } = state;
  const battery = problem ? null : batteryWords(mouse);
  return (
    <View
      style={{
        height: POPOVER.header,
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACE.m,
        paddingLeft: SPACE.xs,
      }}
    >
      <Svg markup={MOUSE} size={POPOVER.glyph} color={colors.textMuted} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Words isStrong>{problem || !mouse ? APP_NAME : mouseName(mouse)}</Words>
      </View>
      {battery && <Words isQuiet>{battery}</Words>}
      <GlyphButton
        testID="open-window"
        glyph={MORE}
        label={`Open ${APP_NAME}`}
        size="large"
        quiet
        onPress={onOpen}
      />
    </View>
  );
}

function PopoverRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View
      style={{
        height: POPOVER.row,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: SPACE.xs,
      }}
    >
      <Words>{label}</Words>
      {children}
    </View>
  );
}

interface MousePopoverProps {
  store: MouseStore;
  onOpen: () => void;
}

export function MousePopover({ store, onOpen }: MousePopoverProps) {
  const state = useMouse(store);
  const { mouse, problem, failure } = state;
  const computers = mouse ? computersOf(mouse) : [];
  const wheel = problem ? null : (mouse?.smartShift ?? null);
  const words = problem ? problemWords(problem) : null;
  return (
    <View testID="popover" style={{ flex: 1, flexDirection: 'column', gap: SPACE.m }}>
      <Header state={state} onOpen={onOpen} />
      {words && (
        <View testID={`problem:${problem}`} style={{ paddingHorizontal: SPACE.xs, gap: SPACE.xs }}>
          <Words isStrong>{words.title}</Words>
          <Hint>{words.message}</Hint>
        </View>
      )}
      {!problem && mouse?.dpi && (
        <Presets
          dpi={mouse.dpi.value}
          height={POPOVER.speed}
          gap={SPACE.s}
          onPick={(dpi) => void store.change({ settings: { dpi } })}
        />
      )}
      {wheel && (
        <PopoverRow label="Wheel">
          <Segmented
            testID="wheel-mode"
            options={WHEEL_MODES.map(({ mode, label }) => ({ value: mode, label }))}
            value={wheelMode(wheel)}
            segmentWidth={POPOVER.segment}
            onChange={(mode) =>
              void store.change({ settings: wheelSettings(mode, flickOf(wheel)) })
            }
          />
        </PopoverRow>
      )}
      {!problem && computers.length > 0 && !failure && (
        <PopoverRow label="Computer">
          <ComputerPicker computers={computers} onSwitch={(host) => void store.switchHost(host)} />
        </PopoverRow>
      )}
      {!problem && failure && <Hint>{failure}</Hint>}
    </View>
  );
}
