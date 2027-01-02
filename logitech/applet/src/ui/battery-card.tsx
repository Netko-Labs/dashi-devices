import type { Mouse } from '@dashios/sdk/mice';
import { ProgressBar, SPACE } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import { useSyncExternalStore } from 'react';
import type { ChoiceStore } from '../choices.ts';
import { LOW_PERCENT } from '../low-battery.ts';
import { Card } from './card.tsx';
import { FIGURES } from './measures.ts';
import { Toggle } from './toggle.tsx';
import { Words } from './words.tsx';

interface BatteryCardProps {
  battery: NonNullable<Mouse['battery']>;
  choices: ChoiceStore;
}

export function BatteryCard({ battery: { percent, charging }, choices }: BatteryCardProps) {
  const { isLowBatteryTold } = useSyncExternalStore(choices.subscribe, choices.getSnapshot);
  return (
    <Card title="Battery" testID="battery">
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.gap }}>
        {percent !== null && <Words size={FIGURES.battery} isStrong>{`${percent}%`}</Words>}
        <View style={{ paddingBottom: SPACE.s }}>
          <Words isQuiet>{charging ? 'Charging' : 'Not charging'}</Words>
        </View>
      </View>
      {percent !== null && (
        <View style={{ flexDirection: 'row' }}>
          <ProgressBar value={percent / 100} size="regular" label="Battery" />
        </View>
      )}
      <Toggle
        testID="low-battery"
        label={`Tell me when it’s down to ${LOW_PERCENT}%`}
        isOn={isLowBatteryTold}
        onFlip={(isOn) => choices.set({ isLowBatteryTold: isOn })}
      />
    </Card>
  );
}
