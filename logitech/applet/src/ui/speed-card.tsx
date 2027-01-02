import type { Mouse } from '@dashios/sdk/mice';
import { Slider, SPACE, useColors } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import type { Change } from '../change.ts';
import { dpiRange, dpiWords } from '../pointer.ts';
import { Card, Spring } from './card.tsx';
import { CARD, FIGURES, HALF, PRESET } from './measures.ts';
import { Presets } from './presets.tsx';
import { useHeld } from './use-held.ts';
import { Hint, Words } from './words.tsx';

interface SpeedCardProps {
  dpi: NonNullable<Mouse['dpi']>;
  onChange: (change: Change) => void;
}

export function SpeedCard({ dpi, onChange }: SpeedCardProps) {
  const colors = useColors();
  const [shown, hold] = useHeld(dpi.value);
  const set = (value: number): void => {
    hold(null);
    onChange({ settings: { dpi: Math.round(value) } });
  };
  return (
    <Card title="Speed" testID="speed" isTall>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.m }}>
        <Words size={FIGURES.speed} isStrong>
          {dpiWords(shown)}
        </Words>
        <View style={{ paddingBottom: SPACE.m }}>
          <Words isQuiet>DPI</Words>
        </View>
      </View>
      <View accessibilityLabel="Pointer speed in DPI">
        <Slider
          testID="dpi"
          value={shown}
          range={dpiRange(dpi)}
          width={HALF}
          onChange={(value) => hold(Math.round(value))}
          onCommit={set}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Hint>Slow</Hint>
          <Hint>Fast</Hint>
        </View>
      </View>
      <Presets
        dpi={shown}
        height={PRESET.height}
        gap={PRESET.gap}
        inset={SPACE.inset}
        onPick={set}
      />
      <Hint>Put “Next speed” on a button to step through these three.</Hint>
      <Spring />
      <View style={{ height: CARD.edge, backgroundColor: colors.separator }} />
      <Hint>Tracking speed stays in Settings › Mouse, for any mouse.</Hint>
    </Card>
  );
}
