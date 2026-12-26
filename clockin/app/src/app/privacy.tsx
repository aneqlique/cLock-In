import { useRouter } from 'expo-router';
import { CircleButton } from '@/components/buttons';
import { Panel } from '@/components/Panel';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { space } from '@/theme/tokens';

const PARTS: { title: string; lines: string[] }[] = [
  {
    title: 'What we keep',
    lines: [
      'Your name, username, email, photo and bio, and a scrambled version of your password.',
      'What you add: tasks, Journal entries, photos, songs, place names, posts, moments, comments and messages.',
      'Your time zone, so friends see the right status.',
    ],
  },
  {
    title: 'What stays on your phone',
    lines: ['Your steps, your clock color, and the tasks you hide.', 'Your exact location. We only save the place name you pick.'],
  },
  {
    title: 'Who sees it',
    lines: [
      'Journal entries: only you, until you share one.',
      'Posts: the people you choose. Moments: friends, for 7 days. Messages: you and the friend you write to.',
      'Your status: friends see the kind of task, never its name. You can turn it off in Settings.',
      'The people who run cLock-In can reach what is on the server, to keep it working and to check reports. Messages are not end-to-end encrypted.',
      'We never sell your data, and there are no ads.',
    ],
  },
  {
    title: 'Services we use',
    lines: [
      'MongoDB Atlas stores your data and Cloudinary stores your photos.',
      'Song search asks Apple. Place suggestions come from the map service on your phone.',
      'If the app crashes, it sends us the error, the app version and your phone’s system version, without your account.',
    ],
  },
  {
    title: 'Deleting your data',
    lines: [
      'Delete single things any time, or your whole account in Settings.',
      'Backups can hold deleted data for about 8 more weeks.',
      'Photos added before December 27, 2026 may need to be removed by hand. Send us feedback before you delete your account if you want that.',
    ],
  },
  {
    title: 'Rules',
    lines: [
      'You need to be at least 13.',
      'Be kind. No bullying, hate, threats, sexual content, spam, or photos of people who don’t want to be shown.',
      'Only share what is yours to share. You keep the rights to everything you add.',
      'Report anything that breaks these rules from its menu, or by holding a comment or message. We can remove it and suspend accounts.',
      'cLock-In is still being tested, so things can break or change.',
    ],
  },
];

/** What happens to people's data, and the rules, in plain words. Also open while logged out. */
export default function PrivacyScreen() {
  const router = useRouter();
  return (
    <Screen tabs={false} header={<HeaderPanel title="Privacy and rules" left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />} />}>
      {PARTS.map(({ title, lines }) => (
        <Panel key={title} style={{ gap: space.md }}>
          <Text variant="title" accessibilityRole="header">{title}</Text>
          {lines.map((line) => <Text key={line}>{line}</Text>)}
        </Panel>
      ))}
      <Text variant="small" muted center style={{ padding: space.lg }}>Last changed December 27, 2026. Questions? Use Send feedback in Settings.</Text>
    </Screen>
  );
}
