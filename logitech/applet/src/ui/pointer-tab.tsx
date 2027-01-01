import type { Mouse } from '@dashios/sdk/mice';
import { SPACE } from '@dashios/ui';
import type { Change } from '../change.ts';
import { Card, Column, Columns } from './card.tsx';
import { SpeedCard } from './speed-card.tsx';
import { Toggle } from './toggle.tsx';
import { WheelCard } from './wheel-card.tsx';

const TOGGLES = [
  { setting: 'invertScroll', label: 'Reverse the wheel' },
  { setting: 'invertThumbWheel', label: 'Reverse the thumb wheel' },
  { setting: 'hiResScroll', label: 'Fine scrolling' },
] as const;

interface PointerTabProps {
  mouse: Mouse;
  onChange: (change: Change) => void;
}

export function PointerTab({ mouse, onChange }: PointerTabProps) {
  const { dpi, smartShift } = mouse;
  const toggles = TOGGLES.filter(({ setting }) => mouse[setting] !== null);
  return (
    <Columns testID="tab:pointer">
      <Column>{dpi && <SpeedCard dpi={dpi} onChange={onChange} />}</Column>
      <Column>
        {smartShift && <WheelCard smartShift={smartShift} onChange={onChange} />}
        {toggles.length > 0 && (
          <Card title="Scrolling" testID="scrolling" isTall gap={SPACE.s}>
            {toggles.map(({ setting, label }) => (
              <Toggle
                key={setting}
                testID={`toggle:${setting}`}
                label={label}
                isOn={mouse[setting] === true}
                onFlip={(isOn) => onChange({ settings: { [setting]: isOn } })}
              />
            ))}
          </Card>
        )}
      </Column>
    </Columns>
  );
}
