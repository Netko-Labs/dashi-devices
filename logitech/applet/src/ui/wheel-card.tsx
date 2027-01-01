import type { Mouse } from '@dashios/sdk/mice';
import { OPACITY, Segmented, Slider, SPACE } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import type { Change } from '../change.ts';
import {
  FLICK_RANGE,
  flickOf,
  flickWords,
  WHEEL_MODES,
  wheelMode,
  wheelSettings,
} from '../pointer.ts';
import { Card } from './card.tsx';
import { HALF, segmentWidth } from './measures.ts';
import { useHeld } from './use-held.ts';
import { Hint, Words } from './words.tsx';

interface WheelCardProps {
  smartShift: NonNullable<Mouse['smartShift']>;
  onChange: (change: Change) => void;
}

export function WheelCard({ smartShift, onChange }: WheelCardProps) {
  const mode = wheelMode(smartShift);
  const isSmart = mode === 'smart';
  const [flick, hold] = useHeld(flickOf(smartShift));
  return (
    <Card title="Wheel" testID="wheel">
      <Segmented
        testID="wheel-mode"
        options={WHEEL_MODES.map(({ mode: value, label }) => ({ value, label }))}
        value={mode}
        segmentWidth={segmentWidth(HALF, WHEEL_MODES.length)}
        onChange={(next) => onChange({ settings: wheelSettings(next, flick) })}
      />
      <Hint>{WHEEL_MODES.find((each) => each.mode === mode)?.hint ?? ''}</Hint>
      <View
        accessibilityLabel="How hard to flick before the wheel spins freely"
        style={{ gap: SPACE.xs, ...(!isSmart && { opacity: OPACITY.half }) }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Words>Lets go after</Words>
          <Words isStrong>{flickWords(flick)}</Words>
        </View>
        <Slider
          testID="flick"
          value={Math.min(flick, FLICK_RANGE.max)}
          range={FLICK_RANGE}
          width={HALF}
          disabled={!isSmart}
          onChange={(value) => hold(Math.round(value))}
          onCommit={(value) => {
            hold(null);
            onChange({ settings: wheelSettings('smart', Math.round(value)) });
          }}
        />
      </View>
    </Card>
  );
}
