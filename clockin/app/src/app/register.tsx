import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Keyboard, TextInput, View } from 'react-native';
import { api, errorMessage } from '@/api';
import { Button, Icon } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { ErrorNote, Field } from '@/components/fields';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { AuthPage } from '@/features/settings/AuthPage';
import { isEmail } from '@/features/settings/validation';
import { useSession } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

type Input = ComponentRef<typeof TextInput>;
const FIELDS = ['firstName', 'lastName', 'email', 'username', 'password', 'confirm'] as const;
type FieldKey = (typeof FIELDS)[number];
type Form = Record<FieldKey, string>;

const validate = (f: Form): Record<FieldKey, string | null> => ({
  firstName: f.firstName.trim() ? null : 'Required',
  lastName: f.lastName.trim() ? null : 'Required',
  email: !f.email.trim() ? 'Email is required' : isEmail(f.email) ? null : 'Enter a valid email',
  username: !f.username.trim() ? 'Username is required' : f.username.trim().length < 3 ? 'Min 3 characters' : null,
  password: f.password.length < 6 ? 'Min 6 characters' : null,
  confirm: f.confirm === f.password ? null : 'Passwords do not match',
});

export default function RegisterScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const { signIn } = useSession();
  const inputs = useRef<Partial<Record<FieldKey, Input | null>>>({});
  const [form, setForm] = useState<Form>({ firstName: '', lastName: '', email: '', username: '', password: '', confirm: '' });
  const [agree, setAgree] = useState(false);
  const [tried, setTried] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errors = validate(form);
  const [invite, setInvite] = useState('');
  // Without an answer, the server still says so when a code is missing
  const { data } = useQuery({ queryKey: ['sign-up'], queryFn: api.signUpInfo });
  const inviteOnly = !!data?.inviteOnly;

  const toLogin = () => (router.canGoBack() ? router.back() : router.replace('/login'));

  const submit = async () => {
    setTried(true);
    if (loading) return;
    const invalid = FIELDS.find((key) => errors[key]);
    if (invalid) {
      inputs.current[invalid]?.focus();
      return;
    }
    if (inviteOnly && !invite.trim()) {
      setError('Enter your invite code.');
      return;
    }
    if (!agree) {
      setError('Please agree to the privacy page and rules.');
      return;
    }
    Keyboard.dismiss();
    setLoading(true);
    setError(null);
    const username = form.username.trim();
    try {
      await api.register({
        firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), username, password: form.password,
        ...(inviteOnly && { inviteCode: invite.trim() }),
      });
    } catch (e) {
      setError(`Sign up failed. ${errorMessage(e)}`);
      setLoading(false);
      return;
    }
    // The account exists now, so a failure from here on isn't a failed sign up.
    try {
      await signIn(username, form.password);
    } catch {
      toast('Account created — please log in.');
      toLogin();
    } finally {
      setLoading(false);
    }
  };

  const bind = (key: FieldKey) => {
    const next = FIELDS[FIELDS.indexOf(key) + 1];
    return {
      ref: (input: Input | null) => {
        inputs.current[key] = input;
      },
      value: form[key],
      onChangeText: (value: string) => setForm((f) => ({ ...f, [key]: value })),
      error: tried ? errors[key] : null,
      returnKeyType: next ? ('next' as const) : ('done' as const),
      submitBehavior: next ? ('submit' as const) : ('blurAndSubmit' as const),
      onSubmitEditing: () => (next ? inputs.current[next]?.focus() : void submit()),
    };
  };
  const plain = { autoCapitalize: 'none', autoCorrect: false } as const;

  return (
    <AuthPage
      title="Create your account"
      subtitle="Plan your day on the clock, journal it, share it."
      creatureWidth={104}
      question="Already have an account?"
      link="Log in"
      onLink={toLogin}
    >
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Field label="First name" autoCapitalize="words" autoComplete="given-name" {...bind('firstName')} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Last name" autoCapitalize="words" autoComplete="family-name" {...bind('lastName')} />
        </View>
      </View>
      <Field label="Email" icon="mail-outline" keyboardType="email-address" autoComplete="email" {...plain} {...bind('email')} />
      <Field label="Username" icon="alternate-email" autoComplete="username-new" {...plain} {...bind('username')} />
      <Field label="Password" icon="lock-outline" secureTextEntry autoComplete="new-password" {...plain} {...bind('password')} />
      <Field label="Confirm password" icon="lock-outline" secureTextEntry autoComplete="new-password" {...plain} {...bind('confirm')} />
      {inviteOnly && <Field label="Invite code" icon="vpn-key" value={invite} onChangeText={setInvite} {...plain} />}
      <Tap
        haptic
        scaleTo={0.98}
        accessibilityRole="checkbox"
        accessibilityLabel="I agree to the privacy page and rules"
        accessibilityState={{ checked: agree }}
        onPress={() => {
          setAgree(!agree);
          setError(null);
        }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}
      >
        <View style={{ width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: agree ? c.accent : c.circle, borderWidth: 1.5, borderColor: agree ? c.accent : c.outline }}>
          {agree && <Icon name="check" size={18} color={c.onAccent} />}
        </View>
        <Text muted style={{ flex: 1 }}>I agree to the privacy page and rules</Text>
      </Tap>
      <Tap hitSlop={8} accessibilityRole="link" onPress={() => router.push('/privacy')} style={{ alignSelf: 'flex-start', paddingVertical: 4 }}>
        <Text variant="label">Read them</Text>
      </Tap>
      <ErrorNote message={error} />
      <Button label="Create account" loading={loading} onPress={submit} />
    </AuthPage>
  );
}
