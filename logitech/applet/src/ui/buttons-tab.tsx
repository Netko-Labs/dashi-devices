import type { Mouse } from '@dashios/sdk/mice';
import { SPACE } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import { useState } from 'react';
import { controlsOf } from '../actions.ts';
import { type Change, giving } from '../change.ts';
import { mouseName } from '../words.ts';
import { ActionList } from './action-list.tsx';
import { Card } from './card.tsx';
import { PAGE } from './measures.ts';
import { MousePicture } from './mouse-picture.tsx';
import { Hint } from './words.tsx';

const GESTURE_BUTTON = 'c3';

interface ButtonsTabProps {
  mouse: Mouse;
  onChange: (change: Change) => void;
}

export function ButtonsTab({ mouse, onChange }: ButtonsTabProps) {
  const [id, setPicked] = useState(GESTURE_BUTTON);
  const controls = controlsOf(mouse);
  const picked = controls.find((control) => control.id === id) ?? controls[0];
  return (
    <View testID="tab:buttons" style={{ flex: 1, flexDirection: 'row', gap: PAGE.gap }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Card title={mouseName(mouse)} testID="mouse" isTall gap={SPACE.xxs}>
          <Hint>{picked ? 'Pick a button on the mouse' : 'Its buttons can’t be changed.'}</Hint>
          {picked && <MousePicture controls={controls} picked={picked.id} onPick={setPicked} />}
        </Card>
      </View>
      {picked && (
        <ActionList
          key={picked.id}
          control={picked}
          onGive={(action) => onChange(giving(picked.id, action))}
        />
      )}
    </View>
  );
}
