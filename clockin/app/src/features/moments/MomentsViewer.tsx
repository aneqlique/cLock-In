import { useQueryClient } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { FlatList, Modal, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, errorMessage } from '@/api';
import { Avatar } from '@/components/Avatar';
import { Badge, CircleButton, Icon } from '@/components/buttons';
import { confirm, EmptyState, toast, ToastHost } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { WholePhoto } from '@/components/photos/Photo';
import { Text } from '@/components/Text';
import { ReportSheet } from '@/features/social/ReportSheet';
import { categoryIcon, postCategory } from '@/lib/categories';
import { timeAgo } from '@/lib/dates';
import type { Moment, MomentPerson } from '@/lib/types';
import { useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Props = {
  people: MomentPerson[];
  /** Whose moments to open */
  personId: string;
  /** Opens on this one instead of their newest */
  momentId?: string;
  onClose: () => void;
};

/** One moment per page. No moment means this person hasn't shared any this week. */
type Page = { key: string; person: MomentPerson; moment?: Moment };

const toPages = (people: MomentPerson[], openId: string): Page[] =>
  people.flatMap((person): Page[] =>
    person.moments.length
      ? person.moments.map((moment) => ({ key: moment._id, person, moment }))
      : person.user._id === openId ? [{ key: person.user._id, person }] : []
  );

/** Moments one at a time. Swipe sideways through someone's, then on to the next friend's. */
export function MomentsViewer(props: Props) {
  return (
    <Modal visible animationType="fade" presentationStyle="fullScreen" statusBarTranslucent onRequestClose={props.onClose}>
      <SafeAreaProvider>
        <Pages {...props} />
      </SafeAreaProvider>
    </Modal>
  );
}

function Pages({ people, personId, momentId, onClose }: Props) {
  const { c, dark } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const queries = useQueryClient();
  const { _id: me } = useUser();
  const list = useRef<FlatList<Page>>(null);
  // Kept as they were on opening, so moments that arrive meanwhile don't move the pages
  const [pages, setPages] = useState(() => toPages(people, personId));
  const [start] = useState(() => {
    const exact = pages.findIndex((p) => p.moment && p.moment._id === momentId);
    return Math.max(0, exact >= 0 ? exact : pages.findIndex((p) => p.person.user._id === personId));
  });
  const [index, setIndex] = useState(start);
  const [reporting, setReporting] = useState<Moment | null>(null);
  const page = pages[Math.min(index, pages.length - 1)];
  if (!page) return null;

  const { user, streak } = page.person;
  const mine = user._id === me;
  const name = mine ? 'Your moments' : user.firstName || user.username;
  const theirs = pages.filter((p) => p.person.user._id === user._id);
  const position = theirs.indexOf(page);

  const remove = async (moment: Moment) => {
    if (!(await confirm({ title: 'Remove this moment?', message: 'Friends will not see it anymore. The photo stays in your Journal.', confirmLabel: 'Remove', destructive: true }))) return;
    try {
      await api.deleteMoment(moment._id);
      queries.invalidateQueries({ queryKey: ['moments'] });
      const left = pages.filter((p) => p.moment?._id !== moment._id);
      if (!left.length) return onClose();
      const next = Math.min(index, left.length - 1);
      setPages(left);
      setIndex(next);
      list.current?.scrollToOffset({ offset: next * width, animated: false });
    } catch (e) {
      toast(`Couldn't remove it. ${errorMessage(e)}`);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.md, backgroundColor: c.panel, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, borderCurve: 'continuous' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Avatar uri={user.profilePicture} name={user.username} size={48} />
          <View style={{ flex: 1 }}>
            <Text variant="title" accessibilityRole="header" numberOfLines={1}>{name}</Text>
            {page.moment && <Text variant="small" muted>{timeAgo(page.moment.createdAt)}</Text>}
          </View>
          {streak > 0 && <View style={{ alignSelf: 'center' }}><Badge icon="local-fire-department" label={`${streak} ${streak === 1 ? 'day' : 'days'}`} color={c.sand} textColor={c.onSand} /></View>}
          <CircleButton icon="close" label="Close" onPress={onClose} />
        </View>
        {theirs.length > 1 && (
          <View accessible accessibilityLabel={`Moment ${position + 1} of ${theirs.length}`} style={{ flexDirection: 'row', gap: 4 }}>
            {theirs.map((p, i) => <View key={p.key} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i === position ? c.accent : c.outline }} />)}
          </View>
        )}
      </View>
      <FlatList
        ref={list}
        horizontal
        pagingEnabled
        data={pages}
        keyExtractor={(p) => p.key}
        initialScrollIndex={start}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        windowSize={3}
        initialNumToRender={1}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const next = Math.round(e.nativeEvent.contentOffset.x / width);
          if (next >= 0 && next < pages.length) setIndex(next);
        }}
        renderItem={({ item }) => (
          <View style={{ width, padding: space.xs, paddingBottom: Math.max(insets.bottom, space.md) }}>
            {item.moment ? (
              <MomentPage moment={item.moment} mine={item.person.user._id === me} onRemove={remove} onReport={setReporting} />
            ) : (
              <EmptyState icon="photo-camera" title="No moments this week" />
            )}
          </View>
        )}
        style={{ flex: 1 }}
      />
      <ReportSheet target={reporting && { kind: 'moment', id: reporting._id }} onClose={() => setReporting(null)} />
      <ToastHost />
    </View>
  );
}

function MomentPage({ moment, mine, onRemove, onReport }: { moment: Moment; mine: boolean; onRemove: (moment: Moment) => void; onReport: (moment: Moment) => void }) {
  const { tint, onTint } = useTheme();
  const category = postCategory(moment);
  const [box, setBox] = useState({ width: 0, height: 0 });
  return (
    <View style={{ flex: 1, gap: space.xs }}>
      <View onLayout={(e) => setBox(e.nativeEvent.layout)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View>
          {box.width > 0 && <WholePhoto uri={moment.image} width={box.width} height={box.height} style={{ borderRadius: radius.xl, borderCurve: 'continuous' }} />}
          {!!moment.note && (
            <View pointerEvents="none" style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: space.lg, alignItems: 'center' }}>
              <View style={{ paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.md, backgroundColor: '#000000A6' }}>
                <Text variant="subtitle" color="#FFFFFF" center>{moment.note}</Text>
              </View>
            </View>
          )}
        </View>
      </View>
      <Panel padded={false} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(category.color) }}>
          <Icon name={categoryIcon(category.icon)} size={20} color={onTint(category.color)} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="subtitle" numberOfLines={1}>{moment.taskTitle}</Text>
          <Text variant="small" muted numberOfLines={1}>{category.name}</Text>
        </View>
        {mine ? (
          <CircleButton size={44} icon="delete-outline" label="Remove moment" onPress={() => onRemove(moment)} />
        ) : (
          <CircleButton size={44} icon="outlined-flag" label="Report moment" onPress={() => onReport(moment)} />
        )}
      </Panel>
    </View>
  );
}
