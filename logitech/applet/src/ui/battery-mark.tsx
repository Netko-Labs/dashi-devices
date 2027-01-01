import type { Mouse } from '@dashios/sdk/mice';
import { SPACE, TYPE, useColors } from '@dashios/ui';
import { Svg, View } from '@mirinjs/metal';
import { batteryWords } from '../words.ts';
import { battery } from './glyphs.ts';
import { BATTERY_MARK } from './measures.ts';
import { Words } from './words.tsx';

/** The battery in the window's chrome row; nothing when the mouse doesn't say. */
export function BatteryMark({ mouse }: { mouse: Mouse | null }) {
  const colors = useColors();
  const words = batteryWords(mouse);
  if (!words) return null;
  return (
    <View
      testID="battery-mark"
      accessibilityLabel={`Mouse battery, ${words}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.s }}
    >
      <Svg
        markup={battery((mouse?.battery?.percent ?? 0) / 100)}
        width={BATTERY_MARK.width}
        height={BATTERY_MARK.height}
        color={colors.textMuted}
      />
      <Words size={TYPE.secondary} isQuiet>
        {words}
      </Words>
    </View>
  );
}
