/**
 * @file Collection-backed binder picker with name filtering and an explicit quantity form.
 * Saves only unallocated owned copies; failed saves keep the selected card and entered quantity.
 */

import { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import CardArtwork from '@/components/cards/CardArtwork';
import ActionButton from '@/components/common/ActionButton';
import EmptyState from '@/components/common/EmptyState';
import Feedback from '@/components/common/Feedback';
import { availableBinderCopies } from '@/domain/binderRules';
import { FINISH_LABELS } from '@/domain/collectionRules';
import { colors, styles } from '@/styles/theme';

/**
 * Select a collection variant and pass its additional copy count to onSave.
 * The parent supplies current binders/entries and dismisses the picker through onClose.
 */
export default function BinderCardPicker({ binder, binders, entries, onSave, onClose }) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [quantity, setQuantity] = useState('1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const available = useMemo(() => availableBinderCopies(binders, entries), [binders, entries]);
  const options = useMemo(() => {
    const filter = query.trim().toLowerCase();
    return entries.filter(
      (entry) =>
        (available.get(entry.id) || 0) > 0 && entry.card.name.toLowerCase().includes(filter),
    );
  }, [entries, available, query]);
  const selected = options.find((entry) => entry.id === selectedId);

  /** Prevent explicit dismissal while a local-storage write is pending. */
  function close() {
    if (lock.current) return;
    Keyboard.dismiss();
    onClose();
  }

  /** Validate the requested copies and retain form values when saving fails. */
  async function submit() {
    if (lock.current || !selected) return;
    setError('');
    const count = Number(quantity);
    const maximum = available.get(selected.id) || 0;
    if (
      !/^\d+$/.test(quantity.trim()) ||
      !Number.isSafeInteger(count) ||
      count < 1 ||
      count > maximum
    ) {
      setError(`Choose a whole-number quantity from 1 to ${maximum}.`);
      return;
    }
    lock.current = true;
    setSaving(true);
    Keyboard.dismiss();
    try {
      await onSave(selected.id, count);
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
          padding: 20,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.45)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss binder card picker"
          disabled={saving}
          onPress={close}
          style={{ position: 'absolute', inset: 0 }}
        />
        <View
          role="dialog"
          aria-modal
          accessibilityViewIsModal
          accessibilityLabel="Add cards to binder"
          style={[
            styles.panel,
            { width: '100%', maxWidth: 620, maxHeight: '85%', backgroundColor: colors.drawer },
          ]}
        >
          <Text accessibilityRole="header" style={styles.heading}>
            Add cards to {binder.name}
          </Text>
          {selected ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{ gap: 16 }}
            >
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <CardArtwork card={selected.card} thumbnail style={{ width: 54, height: 75 }} />
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={styles.body}>{selected.card.name}</Text>
                  <Text style={styles.muted}>
                    {selected.condition} · {FINISH_LABELS[selected.finish]}
                  </Text>
                  <Text style={styles.muted}>
                    {selected.card.setName} · #{selected.card.collectorNumber}
                  </Text>
                </View>
              </View>
              <Text style={styles.muted}>
                {available.get(selected.id)} available · {selected.quantity} owned
              </Text>
              <TextInput
                accessibilityLabel="Copies to add to binder"
                style={styles.input}
                keyboardType="number-pad"
                returnKeyType="done"
                value={quantity}
                onChangeText={setQuantity}
                editable={!saving}
                onSubmitEditing={submit}
              />
              <Feedback error message={error} />
              <ActionButton label="Add to binder" busy={saving} onPress={submit} />
              <ActionButton
                secondary
                label="Back to cards"
                disabled={saving}
                onPress={() => {
                  setSelectedId(null);
                  setError('');
                }}
              />
            </ScrollView>
          ) : (
            <>
              <Text style={styles.muted}>
                Choose owned copies that are not already assigned to a binder.
              </Text>
              <TextInput
                accessibilityLabel="Find collection cards for binder"
                style={styles.input}
                value={query}
                onChangeText={setQuery}
                placeholder="Search your collection"
                placeholderTextColor={colors.muted}
                autoCorrect={false}
              />
              <FlatList
                data={options}
                keyExtractor={(entry) => entry.id}
                keyboardShouldPersistTaps="handled"
                style={{ flexGrow: 0, flexShrink: 1 }}
                ItemSeparatorComponent={PickerSeparator}
                ListEmptyComponent={
                  <EmptyState
                    title={query.trim() ? 'No matching cards' : 'No unassigned copies'}
                    message={
                      entries.length
                        ? 'Try another name or free copies from another binder.'
                        : 'Add cards to your collection first, then assign them here.'
                    }
                  />
                }
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Select ${item.card.name}, ${item.condition}, ${item.finish}, ${item.card.setName}, number ${item.card.collectorNumber} for binder`}
                    onPress={() => {
                      setSelectedId(item.id);
                      setQuantity('1');
                      setError('');
                    }}
                    style={[styles.panel, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}
                  >
                    <CardArtwork card={item.card} thumbnail style={{ width: 44, height: 62 }} />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.body}>{item.card.name}</Text>
                      <Text style={styles.muted}>
                        {item.condition} · {FINISH_LABELS[item.finish]}
                      </Text>
                      <Text style={styles.muted}>
                        {available.get(item.id)} available · {item.quantity} owned
                      </Text>
                    </View>
                  </Pressable>
                )}
              />
            </>
          )}
          <ActionButton secondary label="Cancel" disabled={saving} onPress={close} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Stable spacing component for the collection picker list. */
function PickerSeparator() {
  return <View style={{ height: 10 }} />;
}
