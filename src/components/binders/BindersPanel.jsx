/**
 * @file Binder tiles, opening a binder, and the create-binder dialog. Binders currently store names
 * only; assigning cards is not implemented.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import CreateBinderDialog from '@/components/binders/CreateBinderDialog';
import ActionButton from '@/components/common/ActionButton';
import EmptyState from '@/components/common/EmptyState';
import Feedback from '@/components/common/Feedback';
import { useBinders } from '@/contexts/BinderContext';
import { colors, styles } from '@/styles/theme';

/**
 * Show saved binder names, a selected binder placeholder, or the new-binder dialog.
 */
export default function BindersPanel() {
  const { binders, ready, loadError, retryLoad } = useBinders();
  const [creating, setCreating] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const active = binders.find((binder) => binder.id === activeId);
  if (active)
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.content}>
        <ActionButton secondary label="Back to binders" onPress={() => setActiveId(null)} />
        <View style={styles.row}>
          <MaterialIcons name="menu-book" size={30} color={colors.gold} />
          <Text accessibilityRole="header" style={[styles.heading, { flex: 1 }]}>
            {active.name}
          </Text>
        </View>
        <Text style={styles.muted}>0 copies assigned</Text>
        <EmptyState
          title="No cards assigned yet"
          message="This binder is ready for your collection."
        />
      </ScrollView>
    );
  return (
    <View style={styles.page}>
      <FlatList
        style={styles.page}
        contentContainerStyle={[styles.content, { paddingBottom: 108 }]}
        data={binders}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        keyExtractor={(binder) => binder.id}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <Text style={styles.muted}>
              {binders.length} {binders.length === 1 ? 'binder' : 'binders'} · saved on this device
            </Text>
            <Feedback error message={loadError} />
            {!!loadError && <ActionButton label="Retry loading binders" onPress={retryLoad} />}
          </View>
        }
        ListEmptyComponent={
          !ready && !loadError ? (
            <ActivityIndicator color={colors.gold} accessibilityLabel="Loading binders" />
          ) : loadError ? null : (
            <EmptyState
              title="A home for every collection"
              message="Tap + to create your first binder. Organize by deck, set, or whatever makes sense to you."
            />
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open binder ${item.name}`}
            onPress={() => setActiveId(item.id)}
            style={({ pressed }) => [local.tile, pressed && { opacity: 0.75 }]}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View style={local.icon}>
                <MaterialIcons name="menu-book" size={25} color={colors.gold} />
              </View>
              <MaterialIcons name="chevron-right" size={24} color={colors.gold} />
            </View>
            <View style={{ gap: 6 }}>
              <Text style={styles.heading}>{item.name}</Text>
              <Text style={styles.muted}>0 copies assigned</Text>
            </View>
          </Pressable>
        )}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New binder"
        accessibilityHint="Create a named binder"
        accessibilityState={{ disabled: !ready }}
        disabled={!ready}
        onPress={() => setCreating(true)}
        style={({ pressed }) => [
          local.add,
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
      {creating && <CreateBinderDialog onClose={() => setCreating(false)} />}
    </View>
  );
}
const local = StyleSheet.create({
  tile: {
    flex: 1,
    maxWidth: '49%',
    minHeight: 160,
    gap: 24,
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'space-between',
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.raised,
  },
  add: {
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
  },
});
