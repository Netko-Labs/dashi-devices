import { PickRow, RADIUS, SPACE, useColors, useSurface } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import { useState } from 'react';
import { isChosen, SHORTCUT, shortcutOf } from '../actions.ts';
import { chordWords } from '../chord.ts';
import { type Control, THUMB_WHEEL_ID } from '../types.ts';
import { ACTIONS, CARD } from './measures.ts';
import { ShortcutRecorder } from './shortcut-recorder.tsx';
import { Hint, Title } from './words.tsx';

interface ActionListProps {
  control: Control;
  onGive: (action: string) => void;
}

/** What the picked control can do. Give it the control's id as its key: a recording is one control's. */
export function ActionList({ control, onGive }: ActionListProps) {
  const colors = useColors();
  const surface = useSurface();
  const [isRecording, setRecording] = useState(false);
  const chord = shortcutOf(control.action);
  const isThumbWheel = control.id === THUMB_WHEEL_ID;
  const give = (action: string): void => {
    setRecording(false);
    onGive(action);
  };
  return (
    <View
      testID="actions"
      style={{
        width: ACTIONS.width,
        flexShrink: 0,
        paddingHorizontal: ACTIONS.inset,
        paddingVertical: CARD.top,
        borderRadius: RADIUS.sheet,
        borderWidth: CARD.edge,
        borderColor: colors.separator,
        backgroundColor: surface.card,
      }}
    >
      <View style={{ paddingHorizontal: ACTIONS.words, paddingBottom: SPACE.m, gap: SPACE.xxs }}>
        <Title>{control.name}</Title>
        <Hint>{isThumbWheel ? 'When you roll it' : 'When you press it'}</Hint>
      </View>
      {/* Not the kit's PickList: its arrows choose as they move, and each choice is sent to the mouse. */}
      <View
        focusGroup
        accessibilityRole="listbox"
        accessibilityLabel={control.name}
        style={{ gap: SPACE.px }}
      >
        {control.choices.map(({ action, label, detail }) => (
          <PickRow
            key={action}
            testID={`action:${action}`}
            label={label}
            chosen={!isRecording && isChosen(action, control.action)}
            onPress={() => give(action)}
            {...(detail && { detail })}
          />
        ))}
        {!isThumbWheel && !isRecording && (
          <PickRow
            testID="action:shortcut"
            label="Keyboard shortcut…"
            chosen={chord !== null}
            onPress={() => setRecording(true)}
            {...(chord && { detail: chordWords(chord) })}
          />
        )}
      </View>
      {isRecording && (
        <ShortcutRecorder
          onChord={(pressed) => give(`${SHORTCUT}${pressed}`)}
          onCancel={() => setRecording(false)}
        />
      )}
    </View>
  );
}
