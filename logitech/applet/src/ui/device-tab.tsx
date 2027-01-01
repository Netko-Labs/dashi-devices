import type { Mouse } from '@dashios/sdk/mice';
import { Button, SPACE } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import type { ChoiceStore } from '../choices.ts';
import { connectionWords } from '../words.ts';
import { BatteryCard } from './battery-card.tsx';
import { Card, Column, Columns, Spring } from './card.tsx';
import { ComputersCard } from './computers-card.tsx';
import { SETTING_ROW } from './measures.ts';
import { Words } from './words.tsx';

function Fact({ name, value }: { name: string; value: string }) {
  return (
    <View
      style={{
        minHeight: SETTING_ROW.fact,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Words isQuiet>{name}</Words>
      <Words>{value}</Words>
    </View>
  );
}

interface DeviceTabProps {
  mouse: Mouse;
  choices: ChoiceStore;
  onSwitch: (host: number) => void;
  onReset: () => void;
}

export function DeviceTab({ mouse, choices, onSwitch, onReset }: DeviceTabProps) {
  return (
    <Columns testID="tab:device">
      <Column>
        <ComputersCard mouse={mouse} onSwitch={onSwitch} />
      </Column>
      <Column>
        {mouse.battery && <BatteryCard battery={mouse.battery} choices={choices} />}
        <Card title="This mouse" testID="this-mouse" isTall gap={SPACE.gap}>
          <Fact name="Connected by" value={connectionWords(mouse)} />
          <Fact name="Mouse driver" value="Running" />
          <Spring />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <Button testID="reset" label="Reset this mouse" onPress={onReset} />
          </View>
        </Card>
      </Column>
    </Columns>
  );
}
