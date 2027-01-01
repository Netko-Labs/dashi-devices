import { CLEAR, OPACITY, SEGMENTED_WINDOW, SHADOW, TYPE, useColors } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import type { Computer } from '../computers.ts';
import { POPOVER } from './measures.ts';
import { Words } from './words.tsx';

interface ComputerPickerProps {
  computers: readonly Computer[];
  onSwitch: (host: number) => void;
}

/** The kit's segmented control, but for one that can't be picked: a computer nothing is paired with. */
export function ComputerPicker({ computers, onSwitch }: ComputerPickerProps) {
  const colors = useColors();
  return (
    <View
      testID="computers"
      focusGroup
      accessibilityRole="radiogroup"
      accessibilityLabel="Computer"
      style={{
        flexDirection: 'row',
        height: SEGMENTED_WINDOW.height,
        padding: SEGMENTED_WINDOW.inset,
        gap: SEGMENTED_WINDOW.inset,
        borderRadius: SEGMENTED_WINDOW.trackRadius,
        backgroundColor: colors.button,
      }}
    >
      {computers.map(({ host, isHere, isReachable, words }) => (
        <View
          key={host}
          testID={`computer:${host}`}
          focusable={isReachable}
          accessibilityRole="radio"
          accessibilityLabel={`Computer ${host + 1}, ${words}`}
          accessibilityState={{ checked: isHere, disabled: !isHere && !isReachable }}
          {...(isReachable && { onPress: () => onSwitch(host) })}
          style={{
            width: POPOVER.segment,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: SEGMENTED_WINDOW.segmentRadius,
            backgroundColor: isHere ? colors.selection : CLEAR,
            ...(isReachable && { hoverBackgroundColor: colors.button }),
            ...(isHere && { shadow: SHADOW.sm }),
            ...(!isHere && !isReachable && { opacity: OPACITY.disabled }),
            focusRingColor: colors.focusRing,
          }}
        >
          <Words size={TYPE.secondary} isStrong={isHere} ink={isHere ? colors.onAccent : undefined}>
            {String(host + 1)}
          </Words>
        </View>
      ))}
    </View>
  );
}
