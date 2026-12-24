import { useRouter } from 'expo-router';
import { CircleButton } from '@/components/buttons';
import { HeaderPanel, Screen } from '@/components/Screen';
import { PeopleList } from '@/features/social/ConnectionList';
import { useBlocked } from '@/features/social/people';

export default function BlockedScreen() {
  const router = useRouter();
  return (
    <Screen
      tabs={false}
      header={<HeaderPanel title="Blocked accounts" left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />} />}
    >
      <PeopleList query={useBlocked()} empty={{ icon: 'block', title: 'Nobody is blocked', message: 'You can block someone from the menu on their profile.' }} />
    </Screen>
  );
}
