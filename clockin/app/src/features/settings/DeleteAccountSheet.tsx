import { useState } from 'react';
import { api, errorMessage } from '@/api';
import { Button } from '@/components/buttons';
import { confirm, toast } from '@/components/feedback';
import { ErrorNote, Field } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { useSession, useUser } from '@/state/session';
import { space } from '@/theme/tokens';

/** Deletes the account for good, after the password and one more question. */
export function DeleteAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { _id, username } = useUser();
  const { signOut } = useSession();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => {
    if (busy) return;
    setPassword('');
    setError(null);
    onClose();
  };
  const remove = async () => {
    if (!(await confirm({ title: `Delete @${username}?`, message: "This can't be undone.", confirmLabel: 'Delete', destructive: true }))) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteAccount(_id, password);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
      return;
    }
    await signOut();
    toast('Your account is deleted');
  };
  return (
    <Sheet visible={visible} onClose={close} title="Delete account" footer={<Button label="Delete my account" icon="delete-outline" variant="danger" loading={busy} disabled={!password} onPress={remove} />}>
      <ErrorNote message={error} />
      <Panel style={{ gap: space.lg }}>
        <Text>Your tasks, Journal, photos, posts, moments, comments and messages are deleted, for your friends too. Nobody can bring them back.</Text>
        <Field label="Your password" icon="lock-outline" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" autoCapitalize="none" autoCorrect={false} />
      </Panel>
    </Sheet>
  );
}
