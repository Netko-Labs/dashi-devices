import { RADIUS, useColors, useControlColors } from '@dashios/ui';
import { View, type ViewStyle } from '@mirinjs/metal';
import type { ReactNode } from 'react';

interface PickableProps {
  isChosen: boolean;
  /** What a screen reader says, since its words are drawn inside. */
  label: string;
  testID: string;
  onPress?: () => void;
  style: ViewStyle;
  /** Given the ink its words take on the accent, or nothing at rest. */
  children: (ink: string | undefined) => ReactNode;
}

/** A card that is one of a few: the accent when it is the one. */
export function Pickable({ isChosen, label, testID, onPress, style, children }: PickableProps) {
  const colors = useColors();
  const { knobRest } = useControlColors();
  return (
    <View
      testID={testID}
      focusable={onPress !== undefined}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: isChosen }}
      {...(onPress && { onPress })}
      style={{
        flexDirection: 'column',
        justifyContent: 'center',
        borderRadius: RADIUS.card,
        borderWidth: 1,
        borderColor: isChosen ? colors.selection : colors.separator,
        backgroundColor: isChosen ? colors.selection : knobRest,
        ...(onPress && {
          hoverBackgroundColor: isChosen ? colors.selectionHover : colors.button,
        }),
        focusRingColor: colors.focusRing,
        ...style,
      }}
    >
      {children(isChosen ? colors.onAccent : undefined)}
    </View>
  );
}
