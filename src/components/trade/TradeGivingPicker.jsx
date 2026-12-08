/**
 * @file Modal for filtering and selecting owned variants to give. Hides already-selected entries and
 * passes the selected entry to TradeContext.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FINISH_LABELS } from '@/domain/collectionRules';
import { colors, styles } from '@/styles/theme';
import CardArtwork from '@/components/cards/CardArtwork';
import ActionButton from '@/components/common/ActionButton';
import EmptyState from '@/components/common/EmptyState';

/**
 * Filter entries against the search text and selectedIds, then call onSelect and onClose for a
 * chosen owned variant.
 */
export default function TradeGivingPicker({ entries, selectedIds, onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const options = entries.filter(
    (entry) =>
      !selectedIds.includes(entry.id) &&
      entry.card.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{
          flex: 1,
          padding: 20,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(0,0,0,0.45)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss owned-card picker"
          style={{ position: 'absolute', inset: 0 }}
          onPress={onClose}
        />
        <View
          role="dialog"
          aria-modal
          accessibilityViewIsModal
          accessibilityLabel="Choose cards to give"
          style={[
            styles.panel,
            { width: '100%', maxWidth: 620, maxHeight: '85%', backgroundColor: colors.drawer },
          ]}
        >
          <Text accessibilityRole="header" style={styles.heading}>
            Choose cards to give
          </Text>
          <TextInput
            accessibilityLabel="Find owned cards to give"
            style={styles.input}
            value={query}
            onChangeText={setQuery}
            placeholder="Search your collection"
            placeholderTextColor={colors.muted}
          />
          <FlatList
            data={options}
            keyExtractor={(entry) => entry.id}
            keyboardShouldPersistTaps="handled"
            style={{ flexGrow: 0, flexShrink: 1 }}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            ListEmptyComponent={
              <EmptyState
                title="No available cards"
                message="Try another name, or add cards to your collection first. Already selected entries are hidden."
              />
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Give ${item.card.name}, ${item.condition}, ${item.finish}, ${item.card.setName}, number ${item.card.collectorNumber}`}
                onPress={() => {
                  onSelect(item);
                  onClose();
                }}
                style={[styles.panel, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}
              >
                <CardArtwork card={item.card} thumbnail style={{ width: 44, height: 62 }} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.body}>{item.card.name}</Text>
                  <Text style={styles.muted}>
                    {item.condition} · {FINISH_LABELS[item.finish]} · {item.quantity} owned
                  </Text>
                </View>
                <MaterialIcons name="add" size={24} color={colors.gold} />
              </Pressable>
            )}
          />
          <ActionButton secondary label="Cancel" onPress={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
