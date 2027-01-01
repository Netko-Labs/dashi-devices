import { AppWindow, Notice, Segmented, useTitleBarInset } from '@dashios/ui';
import { ScrollView, View } from '@mirinjs/metal';
import { useState } from 'react';
import { resetting } from '../change.ts';
import type { ChoiceStore } from '../choices.ts';
import type { MouseStore } from '../store.ts';
import { APP_NAME } from '../words.ts';
import { BatteryMark } from './battery-mark.tsx';
import { ButtonsTab } from './buttons-tab.tsx';
import { DeviceTab } from './device-tab.tsx';
import { PAGE, WINDOW } from './measures.ts';
import { NoMouse } from './no-mouse.tsx';
import { PointerTab } from './pointer-tab.tsx';
import { useMouse } from './use-mouse.ts';

const TABS = [
  { value: 'buttons', label: 'Buttons' },
  { value: 'pointer', label: 'Pointer' },
  { value: 'device', label: 'Device' },
] as const;
export type TabId = (typeof TABS)[number]['value'];

interface ControlWindowProps {
  store: MouseStore;
  choices: ChoiceStore;
  start?: TabId;
}

export function ControlWindow({ store, choices, start = 'buttons' }: ControlWindowProps) {
  const { mouse, problem, failure } = useMouse(store);
  const { leading } = useTitleBarInset();
  const [tab, setTab] = useState<TabId>(start);
  const onChange = store.change.bind(store);

  const tabs = (
    <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center' }}>
      <Segmented
        testID="tabs"
        options={TABS}
        value={tab}
        segmentWidth={WINDOW.tab}
        onChange={setTab}
      />
    </View>
  );
  // As wide as what is before the tabs, so they stay in the middle.
  const side = (
    <View
      style={{
        width: Math.max(WINDOW.side, leading),
        flexDirection: 'row',
        justifyContent: 'flex-end',
      }}
    >
      <BatteryMark mouse={mouse} />
    </View>
  );
  const notice = failure && (
    <Notice testID="failure" text={failure} tone="error" onDismiss={store.dismissFailure} />
  );

  if (problem) {
    return (
      <AppWindow title={APP_NAME}>
        <NoMouse problem={problem} onCheck={() => void store.read()} />
      </AppWindow>
    );
  }
  return (
    <AppWindow title={APP_NAME} titleSlot={tabs} toolbar={side} notice={notice}>
      <ScrollView style={{ flex: 1 }}>
        <View style={{ flex: 1, minHeight: WINDOW.body, padding: PAGE.inset }}>
          {mouse && tab === 'buttons' && <ButtonsTab mouse={mouse} onChange={onChange} />}
          {mouse && tab === 'pointer' && <PointerTab mouse={mouse} onChange={onChange} />}
          {mouse && tab === 'device' && (
            <DeviceTab
              mouse={mouse}
              choices={choices}
              onSwitch={(host) => void store.switchHost(host)}
              onReset={() => {
                choices.reset();
                void store.change(resetting(mouse));
              }}
            />
          )}
        </View>
      </ScrollView>
    </AppWindow>
  );
}
