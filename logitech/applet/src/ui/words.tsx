import { TYPE, useColors, WEIGHT } from '@dashios/ui';
import { Text } from '@mirinjs/metal';
import { TITLE } from './measures.ts';

interface WordsProps {
  children: string;
  size?: { size: number; line: number };
  isStrong?: boolean;
  isQuiet?: boolean;
  /** The colour under them, when it isn't a card. */
  ink?: string;
  isCentred?: boolean;
}

export function Words({
  children,
  size = TYPE.body,
  isStrong,
  isQuiet,
  ink,
  isCentred,
}: WordsProps) {
  const colors = useColors();
  return (
    <Text
      style={{
        fontSize: size.size,
        lineHeight: size.line,
        fontWeight: isStrong ? WEIGHT.semibold : WEIGHT.regular,
        color: ink ?? (isQuiet ? colors.textMuted : colors.text),
        ...(isCentred && { textAlign: 'center' }),
      }}
    >
      {children}
    </Text>
  );
}

export function Title({ children }: { children: string }) {
  return (
    <Words size={TITLE} isStrong>
      {children}
    </Words>
  );
}

export function Hint({ children }: { children: string }) {
  return (
    <Words size={TYPE.secondary} isQuiet>
      {children}
    </Words>
  );
}
