import { PICK_ROW, RADIUS, TYPE, useColors } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import { useState } from 'react';
import { chordOf } from '../chord.ts';
import { Words } from './words.tsx';

interface ShortcutRecorderProps {
  onChord: (chord: string) => void;
  onCancel: () => void;
}

/** Takes the keyboard until a chord is pressed; Esc alone lets go of it. */
export function ShortcutRecorder({ onChord, onCancel }: ShortcutRecorderProps) {
  const colors = useColors();
  const [isRefused, setRefused] = useState(false);
  return (
    <View
      testID="shortcut-recorder"
      accessibilityLabel="Press the keys for the shortcut"
      onKeyDown={(key) => {
        const chord = chordOf(key);
        if (chord === 'Escape') onCancel();
        else if (chord) onChord(chord);
        else setRefused(true);
      }}
      style={{
        height: PICK_ROW.height,
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: PICK_ROW.inset,
        borderRadius: RADIUS.control,
        borderWidth: 1,
        borderColor: colors.selection,
      }}
    >
      <Words>{isRefused ? 'Not that key. Try another' : 'Press the keys'}</Words>
      <Words size={TYPE.caption} isQuiet>
        Esc to stop
      </Words>
    </View>
  );
}
