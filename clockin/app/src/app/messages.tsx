import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { errorMessage } from '@/api';
import { Avatar } from '@/components/Avatar';
import { CircleButton } from '@/components/buttons';
import { EmptyState, Skeleton } from '@/components/feedback';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { useChats } from '@/features/messages/messages';
import { FriendList } from '@/features/social/FriendList';
import { timeAgo } from '@/lib/dates';
import { fullName } from '@/lib/people';
import type { Chat } from '@/lib/types';
import { useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** Your chats, the latest first. */
export default function MessagesScreen() {
  const router = useRouter();
  const { data, isPending, error, refetch } = useChats();
  const [picking, setPicking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const open = (id: string) => router.push({ pathname: '/chat/[id]', params: { id } });

  const refresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  return (
    <>
      <Screen
        tabs={false}
        onRefresh={refresh}
        refreshing={refreshing}
        header={
          <HeaderPanel
            title="Messages"
            left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />}
            right={<CircleButton icon="edit" label="New message" onPress={() => setPicking(true)} />}
          />
        }
      >
        {isPending ? (
          [0, 1, 2].map((i) => <Skeleton key={i} height={78} />)
        ) : !data ? (
          <EmptyState icon="cloud-off" title="Couldn't load your messages" message={errorMessage(error)} actionLabel="Try again" onAction={() => void refetch()} />
        ) : data.length ? (
          data.map((chat) => <ChatRow key={chat.person._id} chat={chat} onPress={() => open(chat.person._id)} />)
        ) : (
          <EmptyState icon="chat-bubble-outline" title="No messages yet" message="Say hi to a friend." actionLabel="New message" onAction={() => setPicking(true)} />
        )}
      </Screen>
      <Sheet visible={picking} onClose={() => setPicking(false)} title="New message">
        <FriendList
          onPress={(friend) => {
            setPicking(false);
            setTimeout(() => open(friend._id), 400); // the sheet covers the new page until it's gone
          }}
        />
      </Sheet>
    </>
  );
}

function ChatRow({ chat: { person, last, unread }, onPress }: { chat: Chat; onPress: () => void }) {
  const { c } = useTheme();
  const { _id: me } = useUser();
  const name = fullName(person);
  const said = last.text || 'Sent a post';
  const line = last.from === me ? `You: ${said}` : said;
  return (
    <Tap
      haptic
      scaleTo={0.98}
      accessibilityLabel={`${name}, ${line}, ${timeAgo(last.createdAt)}${unread ? `, ${unread} new` : ''}`}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: c.panel }}
    >
      <Avatar uri={person.profilePicture} name={name} size={54} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
          <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>{name}</Text>
          <Text variant="small" muted>{timeAgo(last.createdAt)}</Text>
        </View>
        <Text variant={unread ? 'bodyStrong' : 'body'} muted={!unread} numberOfLines={1}>{line}</Text>
      </View>
      {unread > 0 && (
        <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: c.sand }}>
          <Text variant="tiny" color={c.onSand}>{unread}</Text>
        </View>
      )}
    </Tap>
  );
}
