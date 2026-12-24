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
import { ClockStylePicker } from '@/features/settings/ClockStylePicker';
import { PhotoPicker } from '@/features/social/EditProfileSheet';
import { categoryIcon, DEFAULT_CATEGORIES } from '@/lib/categories';
import { requestReminderPermission } from '@/lib/notifications';
import type { Category } from '@/lib/types';
import { useSession, useUser } from '@/state/session';
import { useTheme, type ThemeMode } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const SUGGESTIONS: Category[] = [
  ...DEFAULT_CATEGORIES,
  { key: 'gym', name: 'Gym', color: 1, icon: 'fitness' },
  { key: 'reading', name: 'Reading', color: 0, icon: 'book' },
  { key: 'coding', name: 'Coding', color: 1, icon: 'code' },
  { key: 'art', name: 'Art', color: 2, icon: 'brush' },
  { key: 'music', name: 'Music', color: 0, icon: 'music' },
  { key: 'food', name: 'Food', color: 2, icon: 'food' },
  { key: 'errands', name: 'Errands', color: 0, icon: 'cart' },
  { key: 'friends', name: 'Friends', color: 2, icon: 'people' },
];

const STEPS = [
  { title: 'Say hello', hint: 'This is how friends will see you.' },
  { title: 'What fills your days?', hint: 'Pick the categories for your tasks. You can add your own later.' },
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
    if (step === 1) return leave({ categories: SUGGESTIONS.filter((cat) => picked.includes(cat.key)) }, forward);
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {SUGGESTIONS.map((cat) => {
            const on = picked.includes(cat.key);
            return (
              <Chip
                key={cat.key}
                label={cat.name}
                icon={categoryIcon(cat.icon)}
                tone="accent"
                selected={on}
                onPress={() => setPicked(on ? picked.filter((k) => k !== cat.key) : [...picked, cat.key])}
              />
            );
          })}
        </View>
        {!picked.length && <Text variant="small" muted style={{ paddingTop: space.md }}>Pick at least one.</Text>}
      </Panel>
    );
  } else if (step === 2) {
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
          <Button label="Next" loading={busy} disabled={step === 1 && !picked.length} onPress={next} />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
