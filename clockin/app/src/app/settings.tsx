import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { errorMessage, type UserUpdate } from '@/api';
import { CircleButton, Segmented } from '@/components/buttons';
import { confirm, toast } from '@/components/feedback';
import { FieldLabel, Row, Toggle } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Sheet, SheetOption } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { CharacterPicker } from '@/features/character/CharacterPicker';
import { ClockColorPicker } from '@/features/settings/ClockColorPicker';
import { DeleteAccountSheet } from '@/features/settings/DeleteAccountSheet';
import { FeedbackSheet } from '@/features/settings/FeedbackSheet';
import { ClockStylePicker } from '@/features/settings/ClockStylePicker';
import { EditProfileSheet } from '@/features/social/EditProfileSheet';
import type { NotificationSettings } from '@/lib/types';
import { useCategories } from '@/state/data';
import { useSession, useUser } from '@/state/session';
import { useStepsChoice } from '@/state/steps';
import { useTheme, type ThemeMode } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const RINGTONES = ['default', 'chime', 'bell', 'ding'];
const ringtoneLabel = (v: string) => (v ? v[0].toUpperCase() + v.slice(1) : 'Default');

export default function SettingsScreen() {
  const router = useRouter();
  const user = useUser();
  const { updateUser, signOut } = useSession();
  const { mode, setMode } = useTheme();
  const { categories } = useCategories();
  const steps = useStepsChoice();
  const [editing, setEditing] = useState(false);
  const [writing, setWriting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pickingRingtone, setPickingRingtone] = useState(false);
  const notifications: NotificationSettings = {
    ...{ enabled: true, taskReminders: true, socialInteractions: true, ringtone: 'default' },
    ...user.notificationSettings,
  };

  /** Resolves false (after a message) when saving fails. */
  const save = async (updates: UserUpdate) => {
    try {
      await updateUser(updates);
      return true;
    } catch (e) {
      toast(`Couldn't save. ${errorMessage(e)}`);
      return false;
    }
  };
  const changeTheme = async (next: ThemeMode) => {
    const before = mode;
    setMode(next);
    if (!(await save({ theme: next }))) setMode(before);
  };
  const notify = (change: Partial<NotificationSettings>) =>
    void save({ notificationSettings: { ...notifications, ...change } });

  const logOut = async () => {
    const ok = await confirm({
      title: 'Log out?',
      message: 'You can log back in any time with your username and password.',
      confirmLabel: 'Log out',
    });
    if (ok) await signOut();
  };

  const off = !notifications.enabled;
  return (
    <>
      <Screen
        tabs={false}
        header={<HeaderPanel title="Settings" left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />} />}
      >
        <Section title="Account">
          <Row icon="badge" title="Edit profile" hint="Photo, name, username, bio and email" onPress={() => setEditing(true)} />
          <Row
            icon="category"
            title="Categories"
            hint={`${categories.length} ${categories.length === 1 ? 'category' : 'categories'}`}
            onPress={() => router.push('/categories')}
          />
        </Section>

        <Section title="Appearance">
          <View style={{ gap: space.lg, paddingTop: space.xs }}>
            <View>
              <FieldLabel>Theme</FieldLabel>
              <Segmented<ThemeMode>
                value={mode}
                onChange={changeTheme}
                options={[
                  { value: 'light', label: 'Light', icon: 'light-mode' },
                  { value: 'dark', label: 'Dark', icon: 'dark-mode' },
                  { value: 'system', label: 'System', icon: 'brightness-auto' },
                ]}
              />
            </View>
            <View>
              <FieldLabel right={<Text variant="small" muted>{user.timeFormat === '24h' ? '14:30' : '2:30 PM'}</Text>}>Time format</FieldLabel>
              <Segmented<'12h' | '24h'>
                value={user.timeFormat === '24h' ? '24h' : '12h'}
                onChange={(timeFormat) => void save({ timeFormat })}
                options={[{ value: '12h', label: '12-hour' }, { value: '24h', label: '24-hour' }]}
              />
            </View>
            <View>
              <FieldLabel>Clock</FieldLabel>
              <ClockStylePicker />
            </View>
            <View>
              <FieldLabel>Clock color</FieldLabel>
              <ClockColorPicker />
            </View>
            <View>
              <FieldLabel>Character</FieldLabel>
              <CharacterPicker value={user.character} onChange={(character) => void save({ character })} width={92} />
            </View>
          </View>
        </Section>

        <Section title="Notifications">
          <Row
            icon="notifications-none" title="Enable notifications" hint="Receive all notifications"
            right={<Toggle label="Enable notifications" value={notifications.enabled} onChange={(enabled) => notify({ enabled })} />}
          />
          <Row
            icon="alarm" title="Task reminders" hint="Before a task ends, and when its time is up" disabled={off}
            right={<Toggle label="Task reminders" disabled={off} value={notifications.taskReminders} onChange={(taskReminders) => notify({ taskReminders })} />}
          />
          <Row
            icon="favorite-border" title="Social interactions" hint="Show likes and comments in Notifications" disabled={off}
            right={<Toggle label="Social interactions" disabled={off} value={notifications.socialInteractions} onChange={(socialInteractions) => notify({ socialInteractions })} />}
          />
          <Row icon="music-note" title="Ringtone" hint={ringtoneLabel(notifications.ringtone)} disabled={off} onPress={() => setPickingRingtone(true)} />
        </Section>

        <Section title="Privacy">
          <Row
            icon={user.isPrivate ? 'lock-outline' : 'public'}
            title="Private account"
            hint={user.isPrivate ? 'Only followers you approve can see your posts' : 'Everyone can see your posts'}
            right={<Toggle label="Private account" value={!!user.isPrivate} onChange={(isPrivate) => void save({ isPrivate })} />}
          />
          <Row
            icon="face"
            title="Share my status with friends"
            hint={user.shareStatus === false ? 'Only you see your character' : 'Friends see the kind of task you are on, never its name'}
            right={<Toggle label="Share my status with friends" value={user.shareStatus !== false} onChange={(shareStatus) => void save({ shareStatus })} />}
          />
          {steps.choice !== undefined && steps.choice !== 'unavailable' && (
            <Row
              icon="directions-walk"
              title="Count my steps"
              hint="Shown to you only, and kept on this phone"
              right={<Toggle label="Count my steps" value={steps.choice === 'on'} onChange={(on) => void steps.choose(on)} />}
            />
          )}
          <Row icon="block" title="Blocked accounts" onPress={() => router.push('/blocked')} />
        </Section>

        <Section title="Help">
          <Row icon="chat-bubble-outline" title="Send feedback" hint="Something broken, confusing or missing" onPress={() => setWriting(true)} />
          <Row icon="policy" title="Privacy and rules" hint="What we keep, and who sees it" onPress={() => router.push('/privacy')} />
        </Section>

        <Panel>
          <Row icon="logout" title="Log out" danger onPress={logOut} />
          <Row icon="delete-outline" title="Delete my account" danger onPress={() => setDeleting(true)} />
        </Panel>
        <Text variant="small" muted center style={{ paddingVertical: space.lg }}>
          cLock-In · v{Constants.expoConfig?.version ?? ''}
        </Text>
      </Screen>

      <FeedbackSheet visible={writing} onClose={() => setWriting(false)} />
      <DeleteAccountSheet visible={deleting} onClose={() => setDeleting(false)} />
      <EditProfileSheet visible={editing} onClose={() => setEditing(false)} />
      <Sheet visible={pickingRingtone} onClose={() => setPickingRingtone(false)} title="Select ringtone" size="fit">
        {RINGTONES.map((r) => (
          <SheetOption
            key={r}
            icon={r === notifications.ringtone ? 'radio-button-checked' : 'radio-button-unchecked'}
            label={ringtoneLabel(r)}
            onPress={() => {
              setPickingRingtone(false);
              notify({ ringtone: r });
            }}
          />
        ))}
      </Sheet>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel style={{ gap: space.xs }}>
      <Text variant="title" accessibilityRole="header">{title}</Text>
      {children}
    </Panel>
  );
}
