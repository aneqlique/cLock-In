import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { api, errorMessage } from '@/api';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { ErrorNote, Field } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { useSession, useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { isEmail } from '@/features/settings/validation';

const MAX_BIO = 160;

export function EditProfileSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const user = useUser();
  const { updateUser } = useSession();
  const saved = () => ({
    firstName: user.firstName, lastName: user.lastName, username: user.username, bio: user.bio ?? '', email: user.email,
  });
  const [form, setForm] = useState(saved);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Start from the saved profile each time the sheet opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setForm(saved());
      setTried(false);
      setError(null);
    }
  }

  const required = (v: string) => (v.trim() ? null : 'Required');
  const errors = {
    firstName: required(form.firstName),
    lastName: required(form.lastName),
    username: required(form.username),
    email: required(form.email) ?? (isEmail(form.email) ? null : 'Invalid email'),
  };
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChangeText: (v: string) => setForm((f) => ({ ...f, [key]: v })),
    error: tried && key !== 'bio' ? errors[key] : null,
  });

  const save = async () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    setError(null);
    try {
      await updateUser({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username: form.username.trim(),
        bio: form.bio.trim(),
        email: form.email.trim(),
      });
      onClose();
      toast('Profile updated');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Edit profile" action={{ label: 'Save', onPress: save, loading: saving }}>
      <Panel grain style={{ alignItems: 'center' }}>
        <PhotoPicker name={`${form.firstName} ${form.lastName}`.trim() || form.username} />
      </Panel>
      <ErrorNote message={error} />
      <Panel style={{ gap: space.lg }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Field label="First name" autoCapitalize="words" autoComplete="given-name" {...bind('firstName')} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Last name" autoCapitalize="words" autoComplete="family-name" {...bind('lastName')} />
          </View>
        </View>
        <Field label="Username" icon="alternate-email" autoCapitalize="none" autoCorrect={false} {...bind('username')} />
        <Field label="Bio" placeholder="A little about you" multiline maxLength={MAX_BIO} {...bind('bio')} />
        <Field
          label="Email" icon="mail-outline" keyboardType="email-address" autoComplete="email" autoCapitalize="none" autoCorrect={false}
          returnKeyType="done" onSubmitEditing={save} {...bind('email')}
        />
        <Text variant="small" muted>
          Others see your name, username, photo and bio. Your email stays private.
        </Text>
      </Panel>
    </Sheet>
  );
}

/** Picks a new photo and saves it straight away, separately from the form. */
export function PhotoPicker({ name }: { name: string }) {
  const { c } = useTheme();
  const user = useUser();
  const { updateUser } = useSession();
  const [uploading, setUploading] = useState(false);

  const change = async () => {
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
      if (picked.canceled) return;
      setUploading(true);
      const [url] = await api.uploadImages([picked.assets[0]], 800);
      if (!url) throw new Error('Failed to upload image');
      await updateUser({ profilePicture: url });
      toast('Profile picture updated');
    } catch (e) {
      toast(`Couldn't update your photo. ${errorMessage(e)}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Tap haptic accessibilityLabel="Change photo" accessibilityState={{ busy: uploading }} disabled={uploading} onPress={change} style={{ alignItems: 'center', gap: space.md }}>
      <View>
        <Avatar uri={user.profilePicture} name={name} size={104} />
        {uploading && (
          <View style={[StyleSheet.absoluteFill, { borderRadius: 52, backgroundColor: '#00000066', justifyContent: 'center' }]}>
            <ActivityIndicator color="#FFFFFF" />
          </View>
        )}
        <View style={{ position: 'absolute', right: -4, bottom: -4, width: 40, height: 40, borderRadius: 20, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="photo-camera" size={18} color={c.onAccent} />
        </View>
      </View>
      <Text variant="label">Change photo</Text>
    </Tap>
  );
}
