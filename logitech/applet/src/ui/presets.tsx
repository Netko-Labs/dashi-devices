import { TYPE } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import { dpiWords, SPEEDS } from '../pointer.ts';
import { Pickable } from './pickable.tsx';
import { Words } from './words.tsx';

interface PresetsProps {
  dpi: number;
  height: number;
  gap: number;
  /** In from the left, or centred without it. */
  inset?: number;
  onPick: (dpi: number) => void;
}

/** The three speeds "Next speed" steps through. */
export function Presets({ dpi, height, gap, inset, onPick }: PresetsProps) {
  return (
    <View
      testID="presets"
      focusGroup
      accessibilityRole="radiogroup"
      accessibilityLabel="Speed"
      style={{ flexDirection: 'row', flexShrink: 0, gap }}
    >
      {SPEEDS.map((speed) => (
        <Pickable
          key={speed.dpi}
          testID={`speed:${speed.dpi}`}
          label={`${speed.label}, ${speed.dpi}`}
          isChosen={speed.dpi === dpi}
          onPress={() => onPick(speed.dpi)}
          style={{
            flex: 1,
            height,
            ...(inset === undefined ? { alignItems: 'center' } : { paddingLeft: inset }),
          }}
        >
          {(ink) => (
            <>
              <Words isStrong ink={ink}>
                {speed.label}
              </Words>
              <Words size={TYPE.secondary} isQuiet ink={ink}>
                {dpiWords(speed.dpi)}
              </Words>
            </>
          )}
        </Pickable>
      ))}
    </View>
  );
}
