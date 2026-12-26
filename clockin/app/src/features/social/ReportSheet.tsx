import { api, errorMessage, type ReportReason, type ReportTarget } from '@/api';
import { toast } from '@/components/feedback';
import { Sheet, SheetOption } from '@/components/Sheet';
import { Text } from '@/components/Text';
import type { IconName } from '@/lib/categories';
import { space } from '@/theme/tokens';
import { useLast } from './useLast';

const REASONS: { reason: ReportReason; label: string; icon: IconName }[] = [
  { reason: 'spam', label: 'Spam or a scam', icon: 'report' },
  { reason: 'bullying', label: 'Bullying or hate', icon: 'sentiment-very-dissatisfied' },
  { reason: 'sexual', label: 'Nudity or sexual content', icon: 'visibility-off' },
  { reason: 'violence', label: 'Violence or threats', icon: 'warning-amber' },
  { reason: 'self-harm', label: 'Self-harm', icon: 'favorite-border' },
  { reason: 'other', label: 'Something else', icon: 'more-horiz' },
];
const WHAT = { post: 'post', comment: 'comment', moment: 'moment', message: 'message', person: 'account' };

/** Asks what's wrong and reports it. Null `target` means closed. */
export function ReportSheet({ target, onClose }: { target: ReportTarget | null; onClose: () => void }) {
  const last = useLast(target);
  const report = async (reason: ReportReason) => {
    if (!target) return;
    onClose();
    try {
      await api.report({ ...target, reason });
      toast('Thanks. We will look at it.');
    } catch (e) {
      toast(`Couldn't report it. ${errorMessage(e)}`);
    }
  };
  return (
    <Sheet visible={!!target} onClose={onClose} title={last ? `Report this ${WHAT[last.kind]}` : 'Report'} size="fit">
      <Text variant="small" muted center style={{ paddingBottom: space.sm }}>{"They won't know it was you."}</Text>
      {REASONS.map((r) => <SheetOption key={r.reason} icon={r.icon} label={r.label} onPress={() => void report(r.reason)} />)}
    </Sheet>
  );
}
