import { Switch } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import { SETTING_ROW } from './measures.ts';
import { Words } from './words.tsx';

interface ToggleProps {
  label: string;
  testID: string;
  isOn: boolean;
  onFlip: (isOn: boolean) => void;
}

export function Toggle({ label, testID, isOn, onFlip }: ToggleProps) {
  return (
    <View
      style={{
        height: SETTING_ROW.height,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Words>{label}</Words>
      <Switch testID={testID} label={label} on={isOn} onChange={onFlip} />
    </View>
  );
}
