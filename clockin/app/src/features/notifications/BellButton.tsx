import { useRouter } from 'expo-router';
import { CircleButton } from '@/components/buttons';
import { useTheme } from '@/theme/ThemeProvider';
import { useUnreadCount } from './notifications';

/** Opens the notifications. The dot means something new is waiting. */
export function BellButton() {
  const { c } = useTheme();
  const router = useRouter();
  const unread = useUnreadCount();
  return (
    <CircleButton
      icon="notifications-none"
      label={unread ? `Notifications, ${unread} new` : 'Notifications'}
      dot={unread ? c.danger : undefined}
      onPress={() => router.push('/notifications')}
    />
  );
}
