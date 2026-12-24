import * as Haptics from 'expo-haptics';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { errorMessage } from '@/api';
import { Chip, Icon } from '@/components/buttons';
import { CategoryChip } from '@/components/CategoryChip';
import { ErrorNote, Field, FieldLabel } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { CharacterPicture } from '@/features/character/Character';
import { outfitFor } from '@/lib/character';
import { CATEGORY_ICONS, categoryIcon, MAX_CATEGORY_NAME, newCategoryKey, READY_MADE, TINT_COUNT, validateCategoryName } from '@/lib/categories';
import { Text } from '@/components/Text';
import type { Category } from '@/lib/types';
import { useCategories } from '@/state/data';
import { useSession } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space, TINT_NAMES } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Leave out to add a new category */
  existing?: Category | null;
  onSaved?: (category: Category) => void;
  /** Extra content at the bottom, e.g. Delete */
  children?: ReactNode;
};

/** Add or edit a category. Inside another sheet, render it in that sheet's children. */
export function CategoryEditor({ visible, onClose, existing, onSaved, children }: Props) {
  const { c, tint, onTint } = useTheme();
  const { categories } = useCategories();
  const { user, updateUser } = useSession();
  const initial = () => ({
    // Empty while making your own
    key: existing?.key ?? '',
    name: existing?.name ?? '',
    color: existing?.color ?? categories.length % TINT_COUNT,
    icon: existing?.icon ?? 'spa',
  });
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Start fresh each time the sheet opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setDraft(initial());
      setError(null);
    }
  }

  const ready = READY_MADE.filter((cat) => !categories.some((have) => have.key === cat.key));
  const change = (patch: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...patch }));

  const save = async () => {
    const invalid = validateCategoryName(categories, draft.name, existing?.key);
    if (invalid) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      setError(invalid);
      return;
    }
    const name = draft.name.trim();
    const saved: Category = { ...draft, name, key: draft.key || newCategoryKey(name) };
    setSaving(true);
    setError(null);
    try {
      await updateUser({
        categories: existing ? categories.map((cat) => (cat.key === saved.key ? saved : cat)) : [...categories, saved],
      });
      onSaved?.(saved);
      onClose();
    } catch (e) {
      setError(`Couldn't save the category. ${errorMessage(e)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={existing ? 'Edit category' : 'New category'}
      action={{ label: 'Save', onPress: save, loading: saving }}
    >
      <Panel grain style={{ alignItems: 'center', gap: space.lg, paddingBottom: space.xl }}>
        <CharacterPicture kind={user?.character} outfit={outfitFor(draft.key)} width={130} />
        <View style={{ transform: [{ scale: 1.3 }] }}>
          <CategoryChip category={{ ...draft, key: 'preview', name: draft.name.trim() || 'Category' }} />
        </View>
      </Panel>
      {!existing && ready.length > 0 && (
        <Panel>
          <FieldLabel>With their own outfit</FieldLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {ready.map((cat) => {
              const on = cat.key === draft.key;
              return (
                <Chip
                  key={cat.key} label={cat.name} icon={categoryIcon(cat.icon)} tone="accent" selected={on}
                  onPress={() => {
                    setDraft(on ? initial() : cat);
                    setError(null);
                  }}
                />
              );
            })}
          </View>
          <Text variant="small" muted style={{ paddingTop: space.md }}>Or name your own below. It wears the Free time outfit.</Text>
        </Panel>
      )}
      <ErrorNote message={error} />
      <Panel>
        <Field
          label="Name"
          placeholder="e.g. Gym, Reading, Side project"
          value={draft.name}
          onChangeText={(name) => {
            change({ name });
            setError(null);
          }}
          autoCapitalize="words"
          maxLength={MAX_CATEGORY_NAME}
          returnKeyType="done"
        />
      </Panel>
      <Panel>
        <FieldLabel>Color</FieldLabel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {Array.from({ length: TINT_COUNT }, (_, i) => {
            const on = draft.color % TINT_COUNT === i;
            return (
              <Tap
                key={i}
                haptic
                accessibilityLabel={TINT_NAMES[i]}
                accessibilityState={{ selected: on }}
                onPress={() => change({ color: i })}
                style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: tint(i), borderWidth: 3, borderColor: on ? c.text : 'transparent', alignItems: 'center', justifyContent: 'center' }}
              >
                {on && <Icon name="check" size={20} color={onTint(i)} />}
              </Tap>
            );
          })}
        </View>
      </Panel>
      <Panel>
        <FieldLabel>Icon</FieldLabel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {Object.entries(CATEGORY_ICONS).map(([key, icon]) => {
            const on = draft.icon === key;
            return (
              <Tap
                key={key}
                haptic
                accessibilityLabel={key}
                accessibilityState={{ selected: on }}
                onPress={() => change({ icon: key })}
                style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: on ? tint(draft.color) : c.circle, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name={icon} size={22} color={on ? onTint(draft.color) : c.textMuted} />
              </Tap>
            );
          })}
        </View>
      </Panel>
      {children}
    </Sheet>
  );
}
