import type { Mouse } from '@dashios/sdk/mice';
import { Button, SPACE, TYPE } from '@dashios/ui';
import { View } from '@mirinjs/metal';
import { type Computer, computersOf } from '../computers.ts';
import { Card, Spring } from './card.tsx';
import { COMPUTER, FIGURES } from './measures.ts';
import { Pickable } from './pickable.tsx';
import { Hint, Words } from './words.tsx';

function ComputerRow({
  computer: { host, isHere, isReachable, words },
  onSwitch,
}: {
  computer: Computer;
  onSwitch: () => void;
}) {
  const number = String(host + 1);
  return (
    <Pickable
      testID={`computer:${host}`}
      label={`Computer ${number}, ${words}`}
      isChosen={isHere}
      style={{ height: COMPUTER.height, flexShrink: 0, paddingHorizontal: SPACE.page }}
    >
      {(ink) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.page }}>
          <View style={{ width: COMPUTER.number }}>
            <Words size={FIGURES.computer} isStrong ink={ink}>
              {number}
            </Words>
          </View>
          <View style={{ flex: 1, flexDirection: 'column' }}>
            <Words isStrong ink={ink}>{`Computer ${number}`}</Words>
            <Words size={TYPE.secondary} isQuiet ink={ink}>
              {words}
            </Words>
          </View>
          {isReachable && <Button testID={`switch:${host}`} label="Switch" onPress={onSwitch} />}
        </View>
      )}
    </Pickable>
  );
}

const COUNTS: Readonly<Record<number, string>> = { 2: 'two', 3: 'three' };

interface ComputersCardProps {
  mouse: Mouse;
  onSwitch: (host: number) => void;
}

export function ComputersCard({ mouse, onSwitch }: ComputersCardProps) {
  const computers = computersOf(mouse);
  if (computers.length === 0) return null;
  return (
    <Card title="Computers" testID="computers" isTall gap={SPACE.inset}>
      <Hint>{`The mouse can pair with ${COUNTS[computers.length] ?? 'several'} and jump between them.`}</Hint>
      {computers.map((computer) => (
        <ComputerRow
          key={computer.host}
          computer={computer}
          onSwitch={() => onSwitch(computer.host)}
        />
      ))}
      <Spring />
      <Hint>
        After a switch the mouse leaves this computer. The button under it brings it back.
      </Hint>
    </Card>
  );
}
