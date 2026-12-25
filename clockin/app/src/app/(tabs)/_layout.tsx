import * as Notifications from 'expo-notifications';
import { Tabs, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { NavPanel, type NavItem } from '@/components/NavPanel';
import { reselectTab } from '@/lib/reselect';
import { syncReminders } from '@/lib/notifications';
import { useClockTasks, useSeries } from '@/state/data';
import { useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { useUnreadCount } from '@/features/notifications/notifications';
import { useUnreadMessages } from '@/features/messages/messages';
import { useTimeZone } from '@/features/character/useTimeZone';
import { WidgetSync } from '@/widgets/WidgetSync';

const ITEMS: NavItem[] = [
  { name: 'index', label: 'Clock', icon: 'schedule' },
  { name: 'journal', label: 'Journal', icon: 'auto-stories' },
  { name: 'feed', label: 'Feed', icon: 'favorite-border' },
  { name: 'notifications', label: 'Notifications', icon: 'notifications-none' },
  { name: 'profile', label: 'Profile', icon: 'person-outline' },
];

/** Keeps the phone's scheduled reminders in step with tasks, repeats and settings. */
function useReminderSync() {
  const { data, clockTasks } = useClockTasks();
  const { data: series } = useSeries();
  const { notificationSettings } = useUser();
  useEffect(() => {
    if (data && series) syncReminders(clockTasks, series, notificationSettings);
  }, [data, clockTasks, series, notificationSettings]);
}

/** Tapping a reminder opens the Clock, which asks about tasks that are over. */
function useReminderTaps() {
  const router = useRouter();
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(() => router.navigate('/'));
    return () => sub.remove();
  }, [router]);
}

export default function TabsLayout() {
  const { c } = useTheme();
  const unread = useUnreadCount();
  const messages = useUnreadMessages();
  useReminderSync();
  useReminderTaps();
  useTimeZone();
  return (
    <>
      <WidgetSync />
      <Tabs
        screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: c.bg } }}
        tabBar={({ state, navigateToTab }) => (
          <NavPanel
            items={ITEMS}
            news={{ notifications: unread, feed: messages }}
            active={state.routes[state.index].name}
            onSelect={(name) => {
              if (name === state.routes[state.index].name) return reselectTab();
              const route = state.routes.find((r) => r.name === name);
              if (route) navigateToTab(route.key);
            }}
          />
        )}
      >
        {ITEMS.map((i) => (
          <Tabs.Screen key={i.name} name={i.name} options={{ title: i.label }} />
        ))}
      </Tabs>
    </>
  );
}
