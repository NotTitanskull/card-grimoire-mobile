/**
 * @file Binder-name dialog with validation feedback and a guarded asynchronous save. Keeps the entered
 * name when saving fails.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useBinders } from '@/contexts/BinderContext';
import { colors, styles } from '@/styles/theme';
import ActionButton from '@/components/common/ActionButton';
import Feedback from '@/components/common/Feedback';

/**
 * Collect and save a binder name; the onClose prop dismisses the dialog after success or
 * cancellation.
 */
export default function CreateBinderDialog({ onClose }) {
  const { createBinder } = useBinders();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);

  /**
   * Dismiss the keyboard and dialog only when a binder save is not in progress.
   */
  function close() {
    if (!lock.current) {
      Keyboard.dismiss();
      onClose();
    }
  }

  /**
   * Save through BinderContext, closing only on success and preserving the name on failure.
   */
  async function submit() {
    if (lock.current) return;
    lock.current = true;
    setSaving(true);
    setError('');
    Keyboard.dismiss();
    try {
      await createBinder(name);
      onClose();
    } catch (failure) {
      setError(failure.message);
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
          backgroundColor: 'rgba(0,0,0,0.45)',
        }}
      >
        <Pressable
          style={{ position: 'absolute', inset: 0 }}
          accessibilityRole="button"
          accessibilityLabel="Dismiss new binder dialog"
          onPress={close}
          disabled={saving}
        />
        <View
          role="dialog"
          aria-modal
          accessibilityViewIsModal
          accessibilityLabel="New binder"
          style={[styles.panel, { width: '100%', maxWidth: 420, backgroundColor: colors.drawer }]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <MaterialIcons
              name="menu-book"
              size={26}
              color={colors.gold}
              accessibilityElementsHidden
              aria-hidden
            />
            <Text accessibilityRole="header" style={[styles.heading, { flex: 1 }]}>
              New binder
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close new binder dialog"
              disabled={saving}
              onPress={close}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <MaterialIcons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>
          <Text style={styles.muted}>Give your binder a name.</Text>
          <TextInput
            autoFocus
            accessibilityLabel="Binder name"
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="For example, Commander favorites"
            placeholderTextColor={colors.muted}
            editable={!saving}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <Feedback error message={error} />
          <ActionButton label="Create binder" busy={saving} onPress={submit} />
          <ActionButton secondary label="Cancel" disabled={saving} onPress={close} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
