import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { errorMessage } from '@/api';
import { Button, CircleButton } from '@/components/buttons';
import { EmptyState, Skeleton } from '@/components/feedback';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Sheet, SheetOption } from '@/components/Sheet';
import { FollowButton } from '@/features/social/FollowButton';
import { usePerson, useRelationActions, type Connection } from '@/features/social/people';
import { PostList } from '@/features/social/PostList';
import { ProfileCard } from '@/features/social/ProfileCard';
import { ReportSheet } from '@/features/social/ReportSheet';
import { lookOf } from '@/lib/character';
import type { PersonDetails } from '@/lib/types';
import { usePosts } from '@/state/data';

/** Someone else's profile. */
export default function UserScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const person = usePerson(id);
  const back = <CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />;

  if (person.data) return <Profile person={person.data} reload={person.refetch} />;
  return (
    <Screen tabs={false} header={<HeaderPanel title="Profile" left={back} />}>
      {person.isError ? (
        <EmptyState icon="person-off" title="Couldn't open this profile" message={errorMessage(person.error)} actionLabel="Try again" onAction={() => void person.refetch()} />
      ) : (
        <Skeleton height={420} />
      )}
    </Screen>
  );
}

function Profile({ person, reload }: { person: PersonDetails; reload: () => Promise<unknown> }) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [reporting, setReporting] = useState(false);
  const posts = usePosts(person._id);
  const actions = useRelationActions(person);
  const { relation, counts, canSeePosts } = person;
  const { blocked, followsYou, friends } = relation;

  const open = (tab: Connection) =>
    canSeePosts ? () => router.push({ pathname: '/connections/[id]', params: { id: person._id, tab, username: person.username } }) : undefined;
  // The menu has to finish closing before iOS can show the question.
  const fromMenu = (action: () => unknown) => () => {
    setMenu(false);
    setTimeout(action, 400);
  };

  return (
    <>
      <PostList
        tabs={false}
        header={
          <HeaderPanel
            title={`@${person.username}`}
            left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />}
            right={<CircleButton icon="more-horiz" label="More" onPress={() => setMenu(true)} />}
          />
        }
        top={
          <ProfileCard
            person={person}
            look={person.status && lookOf(person.status)}
            note={!friends && followsYou === 'accepted' ? 'follows you' : undefined}
            stats={[
              [{ label: 'Posts', value: counts.posts }, { label: 'Friends', value: counts.friends, onPress: open('friends') }],
              [
                { label: 'Followers', value: counts.followers, onPress: open('followers') },
                { label: 'Following', value: counts.following, onPress: open('following') },
              ],
            ]}
          >
            {followsYou === 'pending' && !blocked && (
              <Button label="Accept follow request" icon="check" loading={actions.busy} onPress={actions.accept} />
            )}
            {friends && (
              <Button label="Message" icon="chat-bubble-outline" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: person._id } })} />
            )}
            <FollowButton person={person} large />
          </ProfileCard>
        }
        query={posts}
        onRefresh={() => Promise.all([reload(), posts.refetch()])}
        errorTitle="Couldn't load their posts"
        empty={
          blocked ? (
            <EmptyState icon="block" title="You blocked this account" message="Unblock them to see their posts." />
          ) : canSeePosts ? (
            <EmptyState icon="auto-awesome" title="Nothing shared yet" />
          ) : (
            <EmptyState icon="lock-outline" title="This account is private" message={relation.following === 'pending' ? "You'll see their posts once they accept your request." : "Follow them to see their posts. They'll need to approve you first."} />
          )
        }
      />
      <Sheet visible={menu} onClose={() => setMenu(false)} title={`@${person.username}`} size="fit">
        {followsYou === 'accepted' && (
          <SheetOption icon="person-remove" label="Remove follower" hint="They'll stop following you" onPress={fromMenu(actions.removeFollower)} />
        )}
        <SheetOption icon="outlined-flag" label="Report" hint="Tell us what's wrong with this account" onPress={fromMenu(() => setReporting(true))} />
        {blocked ? (
          <SheetOption icon="block" label="Unblock" onPress={fromMenu(actions.unblock)} />
        ) : (
          <SheetOption icon="block" label="Block" hint="You won't see each other anywhere" danger onPress={fromMenu(actions.block)} />
        )}
      </Sheet>
      <ReportSheet target={reporting ? { kind: 'person', id: person._id } : null} onClose={() => setReporting(false)} />
    </>
  );
}
