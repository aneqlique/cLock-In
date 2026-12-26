import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard } from 'react-native';
import { api, errorMessage } from '@/api';
import { Button } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { ErrorNote, Field } from '@/components/fields';
import { Text } from '@/components/Text';
import { AuthPage } from '@/features/settings/AuthPage';
import { isEmail } from '@/features/settings/validation';
import { useSession } from '@/state/session';

/** Choose a new password with a code from an email. */
export default function ForgotScreen() {
  const router = useRouter();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    Keyboard.dismiss();
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const ask = () => {
    if (!isEmail(email)) return setError('Enter a valid email');
    void run(async () => {
      await api.forgotPassword(email.trim());
      setSent(true);
    });
  };
  const change = () => {
    if (!code.trim()) return setError('Enter the code from the email');
    if (password.length < 6) return setError('Your new password needs at least 6 characters');
    void run(async () => {
      const { username } = await api.resetPassword({ email: email.trim(), code: code.trim(), password });
      toast('Password changed');
      await signIn(username, password);
    });
  };

  return (
    <AuthPage
      title={sent ? 'Check your email' : 'Forgot your password?'}
      subtitle={sent ? `If ${email.trim()} has an account, a code is on its way. It works for 15 minutes.` : "Enter your email, and we'll send you a code."}
      creatureWidth={140}
      question="Remember it?"
      link="Log in"
      onLink={() => (router.canGoBack() ? router.back() : router.replace('/login'))}
    >
      <ErrorNote message={error} />
      {sent ? (
        <>
          <Field label="Code" icon="pin" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" maxLength={8} />
          <Field label="New password" icon="lock-outline" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" autoCapitalize="none" autoCorrect={false} returnKeyType="go" onSubmitEditing={change} />
          <Button label="Change password" loading={busy} onPress={change} />
          <Button label="Use another email" variant="secondary" disabled={busy} onPress={() => { setSent(false); setCode(''); setError(null); }} />
        </>
      ) : (
        <>
          <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" autoCapitalize="none" autoCorrect={false} returnKeyType="go" onSubmitEditing={ask} />
          <Button label="Send code" loading={busy} onPress={ask} />
          <Text variant="small" muted center>Nothing after a few minutes? Look in your spam folder.</Text>
        </>
      )}
    </AuthPage>
  );
}
