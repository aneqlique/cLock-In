import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { Photo } from '@/components/photos/Photo';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { CharacterPicture } from '@/features/character/Character';
import { lookOf } from '@/lib/character';
import { useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { useCurrentTask, useMoments } from './moments';
import { MomentsViewer } from './MomentsViewer';
import { ShareMomentSheet } from './ShareMomentSheet';

const SIZE = 66;

/** You and your friends in a row, on top of the Feed. */
export function MomentsStrip() {
  const { c } = useTheme();
  const router = useRouter();
  const { _id: me } = useUser();
  const { data } = useMoments();
  const current = useCurrentTask();
  const [sharing, setSharing] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const share = () => (current ? setSharing(true) : toast('Moments go with the task you are doing. Start one on the Clock first.'));
  if (!data) return null;
  return (
    <Panel padded={false} style={{ paddingVertical: space.md }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.lg }}>
        <Bubble label="Share" accessibilityLabel="Share a moment" onPress={share}>
          <View style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: c.sand }}>
            <Icon name="add-a-photo" color={c.onSand} />
          </View>
        </Bubble>
        {data
          .filter((p) => p.moments.length > 0 || p.streak > 0 || (p.status && p.user._id !== me))
          .map((p) => {
            const mine = p.user._id === me;
            const look = p.status && lookOf(p.status);
            const name = mine ? 'You' : p.user.firstName || p.user.username;
            return (
              <Bubble
                key={p.user._id}
                label={name}
                accessibilityLabel={`${name}, ${p.moments.length} ${p.moments.length === 1 ? 'moment' : 'moments'}${p.streak ? `, ${p.streak} day streak` : ''}${look ? `, ${look.label}` : ''}`}
                onPress={() => (p.moments.length ? setOpenId(p.user._id) : router.push({ pathname: '/user/[id]', params: { id: p.user._id } }))}
              >
                <View style={{ padding: 3, borderRadius: SIZE, borderWidth: 2, borderColor: p.moments.length ? c.sand : c.outline }}>
                  {p.moments.length ? (
                    <Photo uri={p.moments[0].image} style={{ width: SIZE - 10, height: SIZE - 10, borderRadius: SIZE }} />
                  ) : (
                    <Avatar uri={p.user.profilePicture} name={p.user.username} size={SIZE - 10} />
                  )}
                </View>
                {look && (
                  <View style={{ position: 'absolute', left: -6, bottom: -6 }}>
                    <CharacterPicture kind={look.kind} outfit={look.outfit} width={34} />
                  </View>
                )}
                {p.streak > 0 && <Streak days={p.streak} />}
              </Bubble>
            );
          })}
      </ScrollView>
      {current && <ShareMomentSheet task={current.raw} visible={sharing} onClose={() => setSharing(false)} />}
      {openId && <MomentsViewer people={data} personId={openId} onClose={() => setOpenId(null)} />}
    </Panel>
  );
}

function Bubble({ label, accessibilityLabel, onPress, children }: { label: string; accessibilityLabel: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Tap haptic scaleTo={0.94} accessibilityLabel={accessibilityLabel} onPress={onPress} style={{ width: SIZE + 4, alignItems: 'center', gap: 5 }}>
      <View>{children}</View>
      <Text variant="tiny" numberOfLines={1}>{label}</Text>
    </Tap>
  );
}

function Streak({ days }: { days: number }) {
  const { c } = useTheme();
  return (
    <View style={{ position: 'absolute', right: -4, bottom: -2, flexDirection: 'row', alignItems: 'center', gap: 1, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: c.accent }}>
      <Icon name="local-fire-department" size={12} color={c.sand} />
      <Text variant="tiny" color={c.onAccent}>{days}</Text>
    </View>
  );
}
