import { Button, pill, SPACE, TYPE, toneOf, useColors, useDark } from '@dashios/ui';
import { Svg, View } from '@mirinjs/metal';
import type { Problem } from '../types.ts';
import { problemWords } from '../words.ts';
import { ALERT, EMPTY_MOUSE } from './glyphs.ts';
import { EMPTY } from './measures.ts';
import { Title, Words } from './words.tsx';

/** The ones to put right; the rest just have no mouse. */
const ALERTS: readonly Problem[] = ['no-driver', 'not-allowed', 'other-app'];

function Badge() {
  const colors = useColors();
  return (
    <View
      style={{
        position: 'absolute',
        right: -SPACE.s,
        bottom: -SPACE.xxs,
        width: EMPTY.badge,
        height: EMPTY.badge,
        borderRadius: pill(EMPTY.badge),
        backgroundColor: toneOf('peach', useDark()).tile,
      }}
    >
      <Svg markup={ALERT} size={EMPTY.badge} color={colors.onAccent} />
    </View>
  );
}

interface NoMouseProps {
  problem: Problem;
  onCheck: () => void;
}

/** Why there is nothing to set, and what to do about it. */
export function NoMouse({ problem, onCheck }: NoMouseProps) {
  const colors = useColors();
  const { title, message } = problemWords(problem);
  return (
    <View
      testID={`problem:${problem}`}
      style={{
        flex: 1,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: SPACE.m,
        paddingBottom: SPACE.xl,
      }}
    >
      <View style={{ position: 'relative', width: EMPTY.width, height: EMPTY.height }}>
        <Svg
          markup={EMPTY_MOUSE}
          width={EMPTY.width}
          height={EMPTY.height}
          color={colors.textDisabled}
        />
        {ALERTS.includes(problem) && <Badge />}
      </View>
      <View style={{ paddingTop: SPACE.m }}>
        <Title>{title}</Title>
      </View>
      <View style={{ maxWidth: EMPTY.words }}>
        <Words size={TYPE.secondary} isQuiet isCentred>
          {message}
        </Words>
      </View>
      {problem === 'other-app' && (
        <View style={{ paddingTop: SPACE.m }}>
          <Button testID="check-again" label="Check again" onPress={onCheck} />
        </View>
      )}
    </View>
  );
}
