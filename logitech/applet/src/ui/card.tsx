import { RADIUS, useColors, useSurface } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import type { ReactNode } from 'react';
import { CARD, PAGE } from './measures.ts';
import { Title } from './words.tsx';

interface CardProps {
  title: string;
  testID: string;
  /** Takes the height its column has left. */
  isTall?: boolean;
  gap?: number;
  children: ReactNode;
}

export function Card({ title, testID, isTall, gap = CARD.gap, children }: CardProps) {
  const colors = useColors();
  const surface = useSurface();
  return (
    <View
      testID={testID}
      style={{
        ...(isTall ? { flex: 1 } : { flexShrink: 0 }),
        flexDirection: 'column',
        gap,
        paddingHorizontal: CARD.inset,
        paddingVertical: CARD.top,
        borderRadius: RADIUS.sheet,
        borderWidth: CARD.edge,
        borderColor: colors.separator,
        backgroundColor: surface.card,
      }}
    >
      <Title>{title}</Title>
      {children}
    </View>
  );
}

/** Two equal columns across the window. */
export function Columns({ testID, children }: { testID: string; children: ReactNode }) {
  return (
    <View testID={testID} style={{ flex: 1, flexDirection: 'row', gap: PAGE.gap }}>
      {children}
    </View>
  );
}

export function Column({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1, minWidth: 0, gap: PAGE.gap }}>{children}</View>;
}

/** The room that pushes what follows to a card's foot. */
export function Spring() {
  return <View style={{ flex: 1 }} />;
}
