import { useRef, useState, type ReactNode } from 'react';
import { Keyboard, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage, type UserUpdate } from '@/api';
import { Button, Chip, CircleButton, Segmented } from '@/components/buttons';
import { Creature } from '@/components/Creature';
import { toast } from '@/components/feedback';
import { Field, FieldLabel, Row, Toggle } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Text } from '@/components/Text';
import { CharacterPicker } from '@/features/character/CharacterPicker';
import { ClockStylePicker } from '@/features/settings/ClockStylePicker';
import { PhotoPicker } from '@/features/social/EditProfileSheet';
import { categoryIcon, DEFAULT_CATEGORIES, MAX_CATEGORIES, READY_MADE } from '@/lib/categories';
import { requestReminderPermission } from '@/lib/notifications';
import { useSession, useUser } from '@/state/session';
import { useTheme, type ThemeMode } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const STEPS = [
  { title: 'Say hello', hint: 'This is how friends will see you.' },
  { title: 'Meet your character', hint: 'It dresses for whatever you are doing. You can switch any time in Settings.' },
  { title: 'What fills your days?', hint: 'Each one has its own outfit for your character. You can add your own later.' },
  { title: 'Your clock', hint: 'Choose how it looks. You can change it any time.' },
  { title: 'Stay on time', hint: 'A nudge before a task ends, and one when its time is up.' },
];

/** Setting up a new account, one step at a time. Each step saves as you go. */
export default function WelcomeScreen() {
  const { c, mode, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useUser();
  const { updateUser } = useSession();
  const [step, setStep] = useState(0);
  const [bio, setBio] = useState(user.bio ?? '');
  const [picked, setPicked] = useState<string[]>(() => (user.categories?.length ? user.categories : DEFAULT_CATEGORIES).map((cat) => cat.key));
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const last = step === STEPS.length - 1;

  const save = async (updates: UserUpdate) => {
    try {
      await updateUser(updates);
      return true;
    } catch (e) {
      toast(`Couldn't save. ${errorMessage(e)}`);
      return false;
    }
  };

  const leave = async (updates: UserUpdate, then: () => void) => {
    setBusy(true);
    if (await save(updates)) then();
    setBusy(false);
  };
  const next = () => {
    Keyboard.dismiss();
    const forward = () => setStep(step + 1);
    if (step === 0) return leave({ bio: bio.trim() }, forward);
    if (step === 2) return leave({ categories: READY_MADE.filter((cat) => picked.includes(cat.key)) }, forward);
    forward();
  };
  // Saving this opens the app
  const finish = () => leave({ onboarded: true }, () => {});
  const allowReminders = async () => {
    setBusy(true);
    if (!(await requestReminderPermission())) toast('Reminders are off. You can turn them on in your phone settings.');
    await finish();
  };
  const changeTheme = async (theme: ThemeMode) => {
    const before = mode;
    setMode(theme);
    if (!(await save({ theme }))) setMode(before);
  };

  let content: ReactNode;
  if (step === 0) {
    content = (
      <>
        <Panel grain style={{ alignItems: 'center' }}>
          <PhotoPicker name={`${user.firstName} ${user.lastName}`.trim() || user.username} />
        </Panel>
        <Panel style={{ gap: space.md }}>
          <Field label="Bio" placeholder="A little about you" multiline maxLength={160} value={bio} onChangeText={setBio} />
          <Row
            icon={user.isPrivate ? 'lock-outline' : 'public'}
            title="Private account"
            hint={user.isPrivate ? 'Only followers you approve can see your posts' : 'Everyone can see your posts'}
            right={<Toggle label="Private account" value={!!user.isPrivate} onChange={(isPrivate) => void save({ isPrivate })} />}
          />
        </Panel>
      </>
    );
  } else if (step === 1) {
    content = (
      <Panel>
        <CharacterPicker value={user.character} onChange={(character) => void save({ character })} width={130} />
      </Panel>
    );
  } else if (step === 2) {
    content = (
      <Panel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {READY_MADE.map((cat) => {
            const on = picked.includes(cat.key);
            return (
              <Chip
                key={cat.key}
                label={cat.name}
                icon={categoryIcon(cat.icon)}
                tone="accent"
                selected={on}
                onPress={() => {
                  if (on) setPicked(picked.filter((k) => k !== cat.key));
                  else if (picked.length < MAX_CATEGORIES) setPicked([...picked, cat.key]);
                  else toast(`You can have up to ${MAX_CATEGORIES} categories.`);
                }}
              />
            );
          })}
        </View>
        {!picked.length && <Text variant="small" muted style={{ paddingTop: space.md }}>Pick at least one.</Text>}
      </Panel>
    );
  } else if (step === 3) {
    content = (
      <Panel style={{ gap: space.lg }}>
        <ClockStylePicker />
        <View>
          <FieldLabel>Time format</FieldLabel>
          <Segmented<'12h' | '24h'>
            value={user.timeFormat === '24h' ? '24h' : '12h'}
            onChange={(timeFormat) => void save({ timeFormat })}
            options={[{ value: '12h', label: '2:30 PM' }, { value: '24h', label: '14:30' }]}
          />
        </View>
        <View>
          <FieldLabel>Theme</FieldLabel>
          <Segmented<ThemeMode>
            value={mode}
            onChange={changeTheme}
            options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]}
          />
        </View>
      </Panel>
    );
  } else {
    content = (
      <Panel grain style={{ alignItems: 'center', paddingVertical: 56 }}>
        <Creature width={170} color={c.text} handColor={c.panel} blink />
      </Panel>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: space.lg, paddingBottom: space.xl, gap: space.lg, backgroundColor: c.panel, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, borderCurve: 'continuous' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 52 }}>
          {step > 0 && <CircleButton icon="arrow-back" label="Back" disabled={busy} onPress={() => setStep(step - 1)} />}
          <View accessible accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`} style={{ flex: 1, flexDirection: 'row', gap: 5 }}>
            {STEPS.map((s, i) => <View key={s.title} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? c.accent : c.line }} />)}
          </View>
          {!last && <Chip label="Skip" onPress={busy ? undefined : finish} />}
        </View>
        <View style={{ gap: 4 }}>
          <Text variant="h1" accessibilityRole="header">{STEPS[step].title}</Text>
          <Text muted>{STEPS[step].hint}</Text>
        </View>
      </View>
      <ScrollView
        ref={scroll}
        key={step}
        // The keyboard shrinks the page: keep the bio in view while typing
        onLayout={() => Keyboard.isVisible() && scroll.current?.scrollToEnd({ animated: false })}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: space.xs, gap: space.xs }}
      >
        {content}
      </ScrollView>
      <View style={{ padding: space.lg, paddingBottom: Math.max(insets.bottom, space.lg), gap: space.sm }}>
        {last ? (
          <>
            <Button label="Turn on reminders" icon="notifications-none" loading={busy} onPress={allowReminders} />
            <Button label="Not now" variant="secondary" disabled={busy} onPress={finish} />
          </>
        ) : (
          <Button label="Next" loading={busy} disabled={step === 2 && !picked.length} onPress={next} />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
