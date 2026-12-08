/**
 * @file Collection page with Cards/Binders switching, deferred name filtering, sorting, totals, and
 * navigation to the add-card drawer.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import CollectionEntry from '@/components/collection/CollectionEntry';
import CollectionViewSwitch from '@/components/collection/CollectionViewSwitch';
import BindersPanel from '@/components/binders/BindersPanel';
import ActionButton from '@/components/common/ActionButton';
import EmptyState from '@/components/common/EmptyState';
import Feedback from '@/components/common/Feedback';
import { useCollection, useCollectionActions } from '@/contexts/CollectionContext';
import { colors, styles } from '@/styles/theme';

/**
 * Provide a stable separator component identity for collection list items.
 */
function EntrySeparator() {
  return <View style={{ height: 12 }} />;
}

/**
 * Render one memoized ownership entry without recreating the row-renderer function.
 */
function renderEntry({ item }) {
  return <CollectionEntry entry={item} />;
}

/**
 * Switch between mounted Cards and Binders views while preserving their local view state.
 */
export default function CollectionScreen() {
  const [view, setView] = useState('cards');
  return (
    <View style={styles.page}>
      <View style={[styles.content, { paddingBottom: 0 }]}>
        <Text style={styles.eyebrow}>YOUR PERSONAL ARCHIVE</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Collection
        </Text>
        <CollectionViewSwitch value={view} onChange={setView} />
      </View>
      <View
        style={{ flex: 1, display: view === 'cards' ? 'flex' : 'none' }}
        aria-hidden={view !== 'cards'}
        accessibilityElementsHidden={view !== 'cards'}
        importantForAccessibility={view === 'cards' ? 'auto' : 'no-hide-descendants'}
      >
        <CardsView />
      </View>
      <View
        style={{ flex: 1, display: view === 'binders' ? 'flex' : 'none' }}
        aria-hidden={view !== 'binders'}
        accessibilityElementsHidden={view !== 'binders'}
        importantForAccessibility={view === 'binders' ? 'auto' : 'no-hide-descendants'}
      >
        <BindersPanel />
      </View>
    </View>
  );
}

/**
 * Derive filtered/sorted entries and totals while keeping filter input responsive.
 */
function CardsView() {
  const { entries, ready, loadError } = useCollection();
  const { retryLoad } = useCollectionActions();
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState('recent');
  // Keep typing urgent while filtering/sorting a growing collection can be deferred.
  const deferredFilter = useDeferredValue(filter);
  const visible = useMemo(() => {
    const query = deferredFilter.trim().toLowerCase();
    return entries
      .filter((entry) => entry.card.name.toLowerCase().includes(query))
      .sort((a, b) =>
        sort === 'name'
          ? a.card.name.localeCompare(b.card.name)
          : b.addedAt.localeCompare(a.addedAt),
      );
  }, [entries, deferredFilter, sort]);
  const { uniquePrintings, copies } = useMemo(
    () => ({
      uniquePrintings: new Set(entries.map((entry) => entry.card.id)).size,
      copies: entries.reduce((sum, entry) => sum + entry.quantity, 0),
    }),
    [entries],
  );

  /**
   * Dismiss the filter keyboard and navigate to the collection add-card drawer.
   */
  function openAddCard() {
    Keyboard.dismiss();
    router.push('/search');
  }
  return (
    <View style={styles.page}>
      <FlatList
        style={styles.page}
        contentContainerStyle={[styles.content, { paddingBottom: 108 }]}
        data={visible}
        accessibilityState={{ busy: filter !== deferredFilter }}
        keyExtractor={(entry) => entry.id}
        renderItem={renderEntry}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={EntrySeparator}
        ListHeaderComponent={
          <View style={{ gap: 16 }}>
            <Text style={styles.muted}>
              {copies.toLocaleString()} {copies === 1 ? 'card' : 'cards'} ·{' '}
              {uniquePrintings.toLocaleString()} unique{' '}
              {uniquePrintings === 1 ? 'printing' : 'printings'}
            </Text>
            <TextInput
              accessibilityLabel="Filter collection by card name"
              style={styles.input}
              value={filter}
              onChangeText={setFilter}
              placeholder="Find a card in your collection"
              placeholderTextColor={colors.muted}
            />
            <View style={styles.row}>
              <ActionButton
                secondary
                label={sort === 'recent' ? '✓ Recently added' : 'Recently added'}
                onPress={() => setSort('recent')}
              />
              <ActionButton
                secondary
                label={sort === 'name' ? '✓ Name A–Z' : 'Name A–Z'}
                onPress={() => setSort('name')}
              />
            </View>
            <Text style={styles.muted}>
              Saved on this device. Tap a card for details; use + and − to change its quantity.
            </Text>
            <Feedback error message={loadError} />
            {!!loadError && <ActionButton label="Retry loading collection" onPress={retryLoad} />}
          </View>
        }
        ListEmptyComponent={
          !ready && !loadError ? (
            <ActivityIndicator color={colors.gold} accessibilityLabel="Loading collection" />
          ) : loadError ? null : (
            <EmptyState
              title={entries.length ? 'No matching cards' : 'Your story starts with one card'}
              message={
                entries.length
                  ? 'Try a different filter or clear the field.'
                  : 'Tap the + button to find and add a card. Your collection stays saved between visits.'
              }
            />
          )
        }
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add cards"
        accessibilityHint="Search for a card to add to your collection"
        accessibilityState={{ disabled: !ready }}
        disabled={!ready}
        onPress={openAddCard}
        style={({ pressed }) => [
          local.addButton,
          !ready && { opacity: 0.5 },
          pressed && { opacity: 0.75 },
        ]}
      >
        <MaterialIcons
          name="add"
          size={30}
          color={colors.background}
          accessibilityElementsHidden
          aria-hidden
        />
      </Pressable>
    </View>
  );
}

const local = StyleSheet.create({
  addButton: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gold,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
});
