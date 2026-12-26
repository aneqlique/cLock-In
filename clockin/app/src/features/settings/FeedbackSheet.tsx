import { useState } from 'react';
import { api, errorMessage } from '@/api';
import { Button } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { ErrorNote, Field } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { APP_INFO } from '@/lib/crashes';
import { space } from '@/theme/tokens';

/** A note to the people who make cLock-In. */
export function FeedbackSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.sendFeedback(text.trim(), APP_INFO);
      setText('');
      onClose();
      toast('Thanks for your feedback!');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible={visible} onClose={() => !busy && onClose()} title="Send feedback" footer={<Button label="Send" icon="send" loading={busy} disabled={!text.trim()} onPress={send} />}>
      <ErrorNote message={error} />
      <Panel style={{ gap: space.md }}>
        <Field label="What should we know?" placeholder="Something broken, confusing or missing" value={text} onChangeText={setText} multiline maxLength={2000} autoFocus autoCapitalize="sentences" style={{ minHeight: 160 }} />
        <Text variant="small" muted>We also get your username, the app version and your phone&apos;s system version.</Text>
      </Panel>
    </Sheet>
  );
}
