import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { AppState } from 'react-native';
import { api, errorMessage } from '@/api';
import { toast } from '@/components/feedback';
import { MAX_PHOTOS } from '@/features/journal/pickPhotos';
import { dateKey } from '@/lib/dates';
import type { Task } from '@/lib/types';
import { usePatchTask } from '@/state/data';

/** Time to change your mind */
const WAIT = 5000;

/** Sends a new photo to your friends after a moment to undo it. It also goes to the task's Journal entry. */
export function useSendSoon() {
  const queries = useQueryClient();
  const patchTask = usePatchTask();
  return useCallback(
    (task: Task, uri: string) => {
      const date = dateKey(new Date());
      let image: string | undefined;
      let kept = false;

      const send = async () => {
        toast('Sending…');
        try {
          // Trying again skips what already worked
          image ??= (await api.uploadImages([{ uri }]))[0];
          if (!kept) {
            const latest = queries.getQueriesData<Task[]>({ queryKey: ['tasks'] }).flatMap(([, list]) => list ?? []).find((t) => t._id === task._id) ?? task;
            const images = latest.images ?? [];
            if (images.length < MAX_PHOTOS) patchTask(task._id, await api.updateTask(task._id, { images: [...images, image] }));
            kept = true;
          }
          await api.shareMoment({ taskId: task._id, image, note: '', date });
          queries.invalidateQueries({ queryKey: ['moments'] });
          toast('Sent to your friends');
        } catch (e) {
          toast(`Couldn't send it. ${errorMessage(e)}`, { label: 'Try again', onPress: () => void send() });
        }
      };

      const stop = () => {
        clearTimeout(timer);
        leaving.remove();
      };
      const go = () => {
        stop();
        void send();
      };
      const timer = setTimeout(go, WAIT);
      // Timers stand still once you leave the app
      const leaving = AppState.addEventListener('change', (state) => state === 'background' && go());
      toast('Sending to your friends…', {
        label: 'Undo',
        onPress: () => {
          stop();
          toast('Not sent');
        },
      });
    },
    [queries, patchTask]
  );
}
