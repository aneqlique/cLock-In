import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Keyboard, TextInput } from 'react-native';
import { errorMessage } from '@/api';
import { Button } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { ErrorNote, Field } from '@/components/fields';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { AuthPage } from '@/features/settings/AuthPage';
import { useSession } from '@/state/session';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useSession();
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usernameError = username.trim() ? null : 'Username is required';
  const passwordError = password.length < 6 ? 'Min 6 characters' : null;

  const logIn = async () => {
    setTried(true);
    if (usernameError || passwordError || loading) return;
    Keyboard.dismiss();
    setLoading(true);
    setError(null);
    try {
      await signIn(username.trim(), password); // the tabs open by themselves
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage
      title="Welcome back"
      subtitle="Log in to keep your day on the clock."
      creatureWidth={168}
      question="Don't have an account?"
      link="Sign up"
      onLink={() => router.push('/register')}
    >
      <ErrorNote message={error} />
      <Field
        label="Username" icon="person-outline" value={username} onChangeText={setUsername} error={tried ? usernameError : null}
        autoComplete="username" autoCapitalize="none" autoCorrect={false}
        returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <Field
        ref={passwordRef} label="Password" icon="lock-outline" value={password} onChangeText={setPassword} error={tried ? passwordError : null}
        secureTextEntry autoComplete="current-password" autoCapitalize="none" autoCorrect={false}
        returnKeyType="go" onSubmitEditing={logIn}
      />
      <Tap hitSlop={8} onPress={() => toast("Password reset isn't available yet.")} style={{ alignSelf: 'flex-end', paddingVertical: 4 }}>
        <Text variant="label" muted>Forgot password?</Text>
      </Tap>
      <Button label="Log in" loading={loading} onPress={logIn} />
    </AuthPage>
  );
}
