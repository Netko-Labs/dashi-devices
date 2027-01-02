import { CLEAR, pill, SPACE, TYPE, useColors, useDark, useSurface } from '@dashios/ui';
import { Svg, View } from '@mirinjs/metal';
import { doing } from '../actions.ts';
import { type Control, THUMB_WHEEL_ID } from '../types.ts';
import { HOLES, LINES, leaders, SHELL } from './glyphs.ts';
import { PICTURE } from './measures.ts';
import { Pickable } from './pickable.tsx';
import { Words } from './words.tsx';

interface Spot {
  label: { left: number; top: number };
  dot: { left: number; top: number };
  leader: string;
}

const LEFT = 0;
const RIGHT = PICTURE.width - PICTURE.label.width;

const SPOTS: Readonly<Record<string, Spot>> = {
  [THUMB_WHEEL_ID]: {
    label: { left: LEFT, top: 40 },
    dot: { left: 231, top: 116 },
    leader: 'M150 66L224 114',
  },
  '56': {
    label: { left: LEFT, top: 116 },
    dot: { left: 228, top: 156 },
    leader: 'M150 142L222 156',
  },
  '53': {
    label: { left: LEFT, top: 192 },
    dot: { left: 222, top: 183 },
    leader: 'M150 218L214 185',
  },
  c3: {
    label: { left: LEFT, top: 268 },
    dot: { left: 202, top: 259 },
    leader: 'M150 294L189 262',
  },
  '52': {
    label: { left: RIGHT, top: 60 },
    dot: { left: 299, top: 106 },
    leader: 'M416 86L314 104',
  },
  c4: {
    label: { left: RIGHT, top: 138 },
    dot: { left: 299, top: 161 },
    leader: 'M416 164L312 161',
  },
};

function Layer({ markup, color }: { markup: string; color: string }) {
  return (
    <View style={{ position: 'absolute', left: 0, top: 0 }}>
      <Svg markup={markup} width={PICTURE.width} height={PICTURE.height} color={color} />
    </View>
  );
}

function Dot({ spot, isPicked }: { spot: Spot; isPicked: boolean }) {
  const colors = useColors();
  return (
    <View
      style={{
        position: 'absolute',
        left: spot.dot.left - PICTURE.dot / 2,
        top: spot.dot.top - PICTURE.dot / 2,
        width: PICTURE.dot,
        height: PICTURE.dot,
        borderRadius: pill(PICTURE.dot),
        borderWidth: PICTURE.ring,
        borderColor: colors.onAccent,
        backgroundColor: isPicked ? colors.selection : colors.textDisabled,
      }}
    />
  );
}

function Label({
  control,
  spot,
  isPicked,
  onPick,
}: {
  control: Control;
  spot: Spot;
  isPicked: boolean;
  onPick: () => void;
}) {
  const does = doing(control);
  return (
    <Pickable
      testID={`control:${control.id}`}
      label={`${control.name}, ${does}`}
      isChosen={isPicked}
      onPress={onPick}
      style={{ position: 'absolute', ...spot.label, ...PICTURE.label, paddingLeft: SPACE.inset }}
    >
      {(ink) => (
        <>
          <Words size={TYPE.secondary} isQuiet ink={ink}>
            {control.name}
          </Words>
          <Words isStrong ink={ink}>
            {does}
          </Words>
        </>
      )}
    </Pickable>
  );
}

interface MousePictureProps {
  controls: readonly Control[];
  picked: string;
  onPick: (control: string) => void;
}

/** The mouse from above, its controls named where they are. */
export function MousePicture({ controls, picked, onPick }: MousePictureProps) {
  const colors = useColors();
  const surface = useSurface();
  const holes = useDark() ? surface.window : surface.card;
  const spots = controls.flatMap((control) => {
    const spot = SPOTS[control.id];
    return spot ? [{ control, spot }] : [];
  });
  return (
    <View
      testID="mouse-picture"
      focusGroup
      accessibilityRole="radiogroup"
      accessibilityLabel="The mouse’s buttons"
      style={{
        position: 'relative',
        width: PICTURE.width,
        height: PICTURE.height,
        backgroundColor: CLEAR,
      }}
    >
      <Layer markup={SHELL} color={colors.text} />
      <Layer markup={HOLES} color={holes} />
      <Layer markup={LINES} color={colors.text} />
      <Layer markup={leaders(spots.map(({ spot }) => spot.leader))} color={colors.text} />
      {spots.map(({ control, spot }) => (
        <Dot key={control.id} spot={spot} isPicked={control.id === picked} />
      ))}
      {spots.map(({ control, spot }) => (
        <Label
          key={control.id}
          control={control}
          spot={spot}
          isPicked={control.id === picked}
          onPick={() => onPick(control.id)}
        />
      ))}
    </View>
  );
}
