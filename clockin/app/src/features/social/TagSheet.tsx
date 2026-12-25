import { useState } from 'react';
import { toast } from '@/components/feedback';
import { Sheet } from '@/components/Sheet';
import type { Tagged } from '@/lib/types';
import { FriendList, FriendRow } from './FriendList';

const MAX_TAGS = 10;

/** Pick the friends who were with you. */
export function TagSheet({ visible, value, onPick, onClose }: {
  visible: boolean; value: Tagged[]; onPick: (people: Tagged[]) => void; onClose: () => void;
}) {
  return visible ? <Picker value={value} onPick={onPick} onClose={onClose} /> : null;
}

function Picker({ value, onPick, onClose }: { value: Tagged[]; onPick: (people: Tagged[]) => void; onClose: () => void }) {
  const [picked, setPicked] = useState(value);
  const toggle = ({ _id, username, firstName, lastName, profilePicture }: Tagged) => {
    if (picked.some((p) => p._id === _id)) return setPicked(picked.filter((p) => p._id !== _id));
    if (picked.length >= MAX_TAGS) return toast(`You can tag up to ${MAX_TAGS} friends.`);
    setPicked([...picked, { _id, username, firstName, lastName, profilePicture }]);
  };
  return (
    <Sheet visible onClose={onClose} title="Tag friends" action={{ label: 'Done', onPress: () => { onPick(picked); onClose(); } }}>
      <FriendList selected={picked.map((p) => p._id)} extra={value} onPress={toggle} />
    </Sheet>
  );
}

/** Everyone tagged in a post. */
export function TaggedSheet({ people, visible, onOpen, onClose }: {
  people: Tagged[]; visible: boolean; onOpen: (id: string) => void; onClose: () => void;
}) {
  if (!people.length) return null;
  return (
    <Sheet visible={visible} onClose={onClose} title="In this post" size="fit">
      {people.map((p) => (
        <FriendRow
          key={p._id}
          friend={p}
          onPress={() => {
            onClose();
            setTimeout(() => onOpen(p._id), 400); // the sheet covers the new page until it's gone
          }}
        />
      ))}
    </Sheet>
  );
}
