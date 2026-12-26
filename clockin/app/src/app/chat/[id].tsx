import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '@/api';
import { Avatar } from '@/components/Avatar';
import { CircleButton, Icon } from '@/components/buttons';
import { confirm, EmptyState, toast } from '@/components/feedback';
import { Field } from '@/components/fields';
import { Photo } from '@/components/photos/Photo';
import { BEHIND_HEADER, HeaderPanel, OverList } from '@/components/Screen';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { useChat, useMessageActions } from '@/features/messages/messages';
import { usePerson } from '@/features/social/people';
import { ReportSheet } from '@/features/social/ReportSheet';
import { dateKey, formatClock, formatDay } from '@/lib/dates';
import { fullName } from '@/lib/people';
import type { Message } from '@/lib/types';
import { useUse24h, useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const MAX_LENGTH = 1000;

/** Your chat with one friend. */
export default function ChatScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const bottom = Math.max(useSafeAreaInsets().bottom, space.sm);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { _id: me } = useUser();
  const focused = useIsFocused();
  const person = usePerson(id);
  const chat = useChat(id, focused);
  const { send, takeBack, markRead } = useMessageActions(id);
  const messages = chat.data?.pages.flatMap((p) => p.messages) ?? [];
  const newest = messages.find((m) => m.from !== me)?._id;
  const name = person.data ? fullName(person.data) : 'Chat';

  useEffect(() => {
    if (focused && newest) markRead().catch(() => {}); // still unread, so the next visit tries again
  }, [focused, newest, markRead]);

  const [reporting, setReporting] = useState<Message | null>(null);
  const askTakeBack = async (message: Message) => {
    const ok = await confirm({ title: 'Unsend this message?', message: `It disappears for ${name} too.`, confirmLabel: 'Unsend', destructive: true });
    if (ok) await takeBack(message._id).catch((e) => toast(`Couldn't unsend it. ${errorMessage(e)}`));
  };

  return (
    // Around the whole page, so it never has to work out where it starts. The space for the home bar isn't needed above the keyboard.
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={space.sm - bottom} style={{ flex: 1, backgroundColor: c.bg }}>
      <OverList>
        <HeaderPanel
          title={name}
          subtitle={person.data && `@${person.data.username}`}
          left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />}
          right={
            person.data && (
              <CircleButton label={`Open ${name}'s profile`} onPress={() => router.navigate({ pathname: '/user/[id]', params: { id } })}>
                <Avatar uri={person.data.profilePicture} name={name} size={48} />
              </CircleButton>
            )
          }
        />
      </OverList>
      {chat.isPending ? (
        <ActivityIndicator color={c.textMuted} style={{ flex: 1 }} />
      ) : !chat.data ? (
        <View style={{ flex: 1, padding: space.xs }}>
          <EmptyState icon="cloud-off" title="Couldn't load this chat" message={errorMessage(chat.error)} actionLabel="Try again" onAction={() => void chat.refetch()} />
        </View>
      ) : messages.length ? (
        <FlatList
          inverted
          data={messages}
          keyExtractor={(m) => m._id}
          style={BEHIND_HEADER.style}
          // Upside down, so the bottom padding is the space under the header
          contentContainerStyle={{ paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: BEHIND_HEADER.top + space.sm }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onEndReached={() => chat.hasNextPage && !chat.isFetching && void chat.fetchNextPage()}
          ListFooterComponent={chat.isFetchingNextPage ? <ActivityIndicator color={c.textMuted} style={{ padding: space.md }} /> : undefined}
          renderItem={({ item, index }) => (
            <Bubble
              message={item}
              mine={item.from === me}
              before={messages[index + 1]}
              onHold={() => (item.from === me ? void askTakeBack(item) : setReporting(item))}
              onPost={(postId) => router.push({ pathname: '/post/[id]', params: { id: postId } })}
            />
          )}
        />
      ) : (
        <View style={{ flex: 1, padding: space.xs }}>
          <EmptyState icon="waving-hand" title="Say hi" message={`This is the start of your chat with ${name}.`} />
        </View>
      )}
      <View style={{ paddingHorizontal: space.sm, paddingTop: 4, paddingBottom: bottom }}>
        {person.data && !person.data.relation.friends ? (
          <Text muted center style={{ padding: space.md }}>You can message each other when you&apos;re friends.</Text>
        ) : (
          chat.data && <Composer send={send} />
        )}
      </View>
      <ReportSheet target={reporting && { kind: 'message', id: reporting._id }} onClose={() => setReporting(null)} />
    </KeyboardAvoidingView>
  );
}

function Bubble({ message, mine, before, onHold, onPost }: {
  message: Message; mine: boolean; before?: Message; onHold: () => void; onPost: (postId: string) => void;
}) {
  const { c } = useTheme();
  const use24h = useUse24h();
  const at = new Date(message.createdAt);
  const newDay = !before || dateKey(new Date(before.createdAt)) !== dateKey(at);
  const follows = !newDay && before.from === message.from;
  const fg = mine ? c.onAccent : c.text;
  const time = formatClock(at, use24h);
  const { post } = message;
  return (
    <View>
      {newDay && (
        <Text variant="small" muted center style={{ paddingTop: space.lg, paddingBottom: space.sm }}>
          {dateKey(at) === dateKey(new Date()) ? 'Today' : formatDay(at)}
        </Text>
      )}
      <Tap
        scaleTo={0.98}
        accessibilityLabel={`${mine ? 'You' : 'They'} said ${[message.text, post && `post ${post.title}`].filter(Boolean).join(', ') || 'a post'}, ${time}`}
        accessibilityHint={[post && 'Tap to open the post', mine ? 'Hold to unsend' : 'Hold to report'].filter(Boolean).join('. ') || undefined}
        onPress={post ? () => onPost(post._id) : undefined}
        onLongPress={onHold}
        style={{
          alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', marginTop: follows ? 3 : space.sm, padding: 6, gap: 4,
          borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: mine ? c.accent : c.panel,
          ...(mine ? { borderBottomRightRadius: 8 } : { borderBottomLeftRadius: 8 }),
        }}
      >
        {post !== undefined && <PostPreview post={post} color={fg} fill={mine ? `${c.onAccent}1F` : c.circle} />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'flex-end', columnGap: space.sm, paddingHorizontal: 9, paddingVertical: 3 }}>
          {!!message.text && <Text color={fg} style={{ flexGrow: 1, flexShrink: 1 }}>{message.text}</Text>}
          <Text variant="tiny" color={mine ? c.onAccentMuted : c.textMuted}>{time}</Text>
        </View>
      </Tap>
    </View>
  );
}

function PostPreview({ post, color, fill }: { post: Message['post']; color: string; fill: string }) {
  return (
    <View style={{ borderRadius: radius.md - 6, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: fill }}>
      {!!post?.image && <Photo uri={post.image} style={{ width: 230, height: 170 }} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md }}>
        {!post && <Icon name="visibility-off" size={17} color={color} />}
        <View style={{ flexShrink: 1 }}>
          <Text variant="label" color={color} numberOfLines={2}>{post ? post.title : "This post isn't available"}</Text>
          {post && <Text variant="small" color={color} numberOfLines={1}>@{post.username}</Text>}
        </View>
      </View>
    </View>
  );
}

function Composer({ send }: { send: (body: { text: string }) => Promise<void> }) {
  const { c } = useTheme();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const canSend = !!text.trim() && !sending;

  const submit = async () => {
    if (!canSend) return;
    setSending(true);
    const sent = text;
    try {
      await send({ text: sent.trim() });
      setText((now) => (now === sent ? '' : now)); // keep anything typed meanwhile
    } catch (e) {
      toast(`Couldn't send it. ${errorMessage(e)}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={{ backgroundColor: c.panel, borderRadius: radius.lg, borderCurve: 'continuous', padding: 6 }}>
      <Field
        placeholder="Message…"
        value={text}
        onChangeText={setText}
        maxLength={MAX_LENGTH}
        autoCapitalize="sentences"
        multiline
        style={{ minHeight: 0, maxHeight: 120 }}
        right={
          sending ? (
            <ActivityIndicator color={c.textMuted} style={{ width: 40, height: 40 }} />
          ) : (
            <CircleButton icon="arrow-upward" label="Send" size={40} active disabled={!canSend} onPress={submit} style={{ marginRight: -10 }} />
          )
        }
      />
    </View>
  );
}
