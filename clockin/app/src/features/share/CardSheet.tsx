import { useEffect, useRef, useState } from 'react';
import { Linking, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { errorMessage } from '@/api';
import { Button, Chip, ChipRow, CircleButton, Icon, Segmented } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { Row, Toggle } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Photo } from '@/components/photos/Photo';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { BACKDROPS, STORY, TEMPLATES, type Template } from './base';
import type { CardInfo } from './cards';
import { canOpenStories, makePicture, openStories, savePicture, shareAnywhere } from './send';
import { ShareCard } from './ShareCard';

type Action = 'share' | 'save' | 'story';

/** Turns a task, a post or your day into a picture to share or keep. Null `card` means closed. */
export function CardSheet({ card, onClose }: { card: CardInfo | null; onClose: () => void }) {
  return card ? <Maker card={card} onClose={onClose} /> : null;
}

function Maker({ card, onClose }: { card: CardInfo; onClose: () => void }) {
  const { c } = useTheme();
  const { height } = useWindowDimensions();
  const { character = 'boy' } = useUser();
  const photos = card.kind === 'tasks' ? card.photos : [];
  const [shape, setShape] = useState<'story' | 'sticker'>('story');
  const [template, setTemplate] = useState<Template>('card');
  const [withCharacter, setWithCharacter] = useState(true);
  const [backdrop, setBackdrop] = useState(BACKDROPS[0]);
  const [photo, setPhoto] = useState<string | null>(photos[0] ?? null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [stories, setStories] = useState(false);
  const picture = useRef<ViewInstance>(null);
  const sticker = shape === 'sticker';
  // Only words, in the picked color: a photo would be behind them, and the preview needs a color they show up on
  const bare = sticker && template !== 'card';
  const behind = bare ? (backdrop.dark ? '#F4F1EA' : '#2A2B2E') : backdrop.fill;
  const shownPhoto = bare ? null : photo;
  const ready = !shownPhoto || loaded === shownPhoto;

  useEffect(() => {
    void canOpenStories().then(setStories);
  }, []);

  const run = async (action: Action) => {
    setBusy(action);
    try {
      const uri = await makePicture(picture, sticker);
      if (action === 'share') await shareAnywhere(uri, sticker);
      else if (action === 'story') await openStories(uri, sticker, { ...backdrop, fill: behind });
      else if (await savePicture(uri)) toast('Saved to your photos');
      else toast("cLock-In isn't allowed to add photos.", { label: 'Settings', onPress: () => void Linking.openSettings() });
    } catch (e) {
      toast(`Couldn't ${action === 'save' ? 'save' : 'share'} the picture. ${errorMessage(e)}`);
    } finally {
      setBusy(null);
    }
  };

  const scale = Math.min(0.75, (height * 0.38) / STORY.height);
  const disabled = !ready || !!busy;
  return (
    <Sheet
      visible
      onClose={onClose}
      title="Make a picture"
      footer={
        <View style={{ gap: space.sm }}>
          {stories && <Button label="Instagram story" icon="auto-awesome" loading={busy === 'story'} disabled={disabled} onPress={() => run('story')} />}
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button label="Save" icon="download" variant="secondary" loading={busy === 'save'} disabled={disabled} onPress={() => run('save')} style={{ flex: 1, backgroundColor: c.panel }} />
            <Button label="Share" icon="ios-share" variant={stories ? 'secondary' : 'primary'} loading={busy === 'share'} disabled={disabled} onPress={() => run('share')} style={{ flex: 1, ...(stories && { backgroundColor: c.panel }) }} />
          </View>
        </View>
      }
    >
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Preview of your ${shape}`}
        style={{ height: STORY.height * scale, alignItems: 'center', justifyContent: 'center', marginVertical: space.sm }}
      >
        <View pointerEvents="none" style={{ borderRadius: sticker && !bare ? 0 : 36, overflow: sticker && !bare ? 'visible' : 'hidden', backgroundColor: bare ? behind : undefined, transform: [{ scale }] }}>
          <ShareCard
            ref={picture}
            card={card}
            template={template}
            withCharacter={withCharacter}
            sticker={sticker}
            backdrop={backdrop}
            photo={shownPhoto}
            kind={character}
            onPhotoLoad={() => setLoaded(photo)}
            onPhotoError={() => {
              setPhoto(null);
              toast("That photo couldn't be loaded.");
            }}
          />
        </View>
      </View>
      <Panel style={{ gap: space.md }}>
        <Segmented value={shape} onChange={setShape} options={[{ value: 'story', label: 'Story' }, { value: 'sticker', label: 'Sticker' }]} />
        <ChipRow>
          {TEMPLATES.map((t) => <Chip key={t.key} label={t.label} icon={t.icon} tone="accent" selected={t.key === template} onPress={() => setTemplate(t.key)} />)}
        </ChipRow>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.md }}>
          {BACKDROPS.map((b) => (
            <Tap
              key={b.name}
              haptic
              accessibilityLabel={b.name}
              accessibilityState={{ selected: b === backdrop }}
              onPress={() => setBackdrop(b)}
              style={{ width: 44, height: 44, borderRadius: 22, padding: 4, borderWidth: 2, borderColor: b === backdrop ? c.accent : 'transparent' }}
            >
              <View style={{ flex: 1, borderRadius: 18, backgroundColor: b.fill, borderWidth: 1, borderColor: c.outline }} />
            </Tap>
          ))}
        </View>
        <Row icon="face" title="Show my character" right={<Toggle label="Show my character" value={withCharacter} onChange={setWithCharacter} />} />
        {photos.length > 0 && !bare && (
          <ChipRow>
            {photos.map((uri, i) => (
              <Tap
                key={uri}
                haptic
                accessibilityLabel={`Photo ${i + 1}`}
                accessibilityState={{ selected: uri === photo }}
                onPress={() => setPhoto(uri)}
                style={{ padding: 3, borderRadius: radius.md, borderWidth: 2, borderColor: uri === photo ? c.accent : 'transparent' }}
              >
                <Photo uri={uri} style={{ width: 58, height: 58, borderRadius: radius.md - 6 }} />
              </Tap>
            ))}
            <Tap
              haptic
              accessibilityLabel="No photo"
              accessibilityState={{ selected: !photo }}
              onPress={() => setPhoto(null)}
              style={{ padding: 3, borderRadius: radius.md, borderWidth: 2, borderColor: photo ? 'transparent' : c.accent }}
            >
              <View style={{ width: 58, height: 58, borderRadius: radius.md - 6, alignItems: 'center', justifyContent: 'center', backgroundColor: c.circle }}>
                <Icon name="hide-image" color={c.textMuted} />
              </View>
            </Tap>
          </ChipRow>
        )}
      </Panel>
    </Sheet>
  );
}

/** The small round button that opens it. */
export const PictureButton = ({ label, size = 44, onPress }: { label: string; size?: number; onPress: () => void }) => {
  const { c } = useTheme();
  return <CircleButton icon="ios-share" label={label} size={size} color={c.panel} onPress={onPress} />;
};
