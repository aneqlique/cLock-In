import { useState } from 'react';
import { api, errorMessage } from '@/api';
import { Button } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { moved, PhotoGrid, savedPhotos } from '@/components/photos/PhotoGrid';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import type { Post } from '@/lib/types';
import { usePatchTask, useRefreshTasks } from '@/state/data';
import { space } from '@/theme/tokens';
import { usePatchPost } from './posts';

/** Puts the photos of a posted entry in another order. Null `post` means closed. */
export function PhotoOrderSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  return post ? <Arrange key={post._id} post={post} onClose={onClose} /> : null;
}

function Arrange({ post, onClose }: { post: Post; onClose: () => void }) {
  const patchPost = usePatchPost();
  const patchTask = usePatchTask();
  const refresh = useRefreshTasks();
  const [images, setImages] = useState(post.images);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!post.taskId) return;
    setBusy(true);
    try {
      patchTask(post.taskId, await api.updateTask(post.taskId, { images }));
      patchPost(post._id, { images });
      refresh().catch(() => {});
      toast('Photo order saved');
      onClose();
    } catch (e) {
      setBusy(false);
      toast(`Couldn't save the order. ${errorMessage(e)}`);
    }
  };

  return (
    <Sheet
      visible
      size="fit"
      title="Photo order"
      onClose={() => !busy && onClose()}
      footer={<Button label="Save order" icon="check" loading={busy} disabled={images.join() === post.images.join()} onPress={save} />}
    >
      <Panel style={{ gap: space.md }}>
        <PhotoGrid photos={savedPhotos(images)} disabled={busy} onMove={(from, to) => setImages(moved(images, from, to))} />
        <Text variant="small" muted>Hold and drag to change the order. It changes in your Journal too.</Text>
      </Panel>
    </Sheet>
  );
}
