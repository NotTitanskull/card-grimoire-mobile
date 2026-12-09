/**
 * @file Live binder contents joined to owned collection variants, with persisted copy controls.
 * Removing an assignment leaves the collection unchanged; ownership reductions trim allocations.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useMemo, useRef, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import BinderCardPicker from '@/components/binders/BinderCardPicker';
import CardRow from '@/components/cards/CardRow';
import ActionButton from '@/components/common/ActionButton';
import EmptyState from '@/components/common/EmptyState';
import Feedback from '@/components/common/Feedback';
import { useBinders } from '@/contexts/BinderContext';
import { useCollection } from '@/contexts/CollectionContext';
import { availableBinderCopies } from '@/domain/binderRules';
import { FINISH_LABELS } from '@/domain/collectionRules';
import { colors, styles } from '@/styles/theme';

/** Show one binder and persist additions/quantity changes through BinderContext. */
export default function BinderContents({ binder, onBack }) {
  const { binders, addToBinder, updateBinderQuantity, syncError, retrySync } = useBinders();
  const { entries, ready, loadError } = useCollection();
  const [picking, setPicking] = useState(false);
  const owned = useMemo(() => new Map(entries.map((entry) => [entry.id, entry])), [entries]);
  const capacities = useMemo(
    () => availableBinderCopies(binders, entries, binder.id),
    [binders, entries, binder.id],
  );
  const contents = binder.assignments.filter((assignment) => owned.has(assignment.entryId));
  const copies = contents.reduce((total, assignment) => total + assignment.quantity, 0);
  return (
    <View style={styles.page}>
      <FlatList
        data={contents}
        keyExtractor={(assignment) => assignment.entryId}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={BinderSeparator}
        ListHeaderComponent={
          <View style={{ gap: 16 }}>
            <ActionButton secondary label="Back to binders" onPress={onBack} />
            <View style={styles.row}>
              <MaterialIcons name="menu-book" size={30} color={colors.gold} />
              <Text accessibilityRole="header" style={[styles.heading, { flex: 1 }]}>
                {binder.name}
              </Text>
            </View>
            <Text accessibilityLiveRegion="polite" style={styles.muted}>
              {copies.toLocaleString()} {copies === 1 ? 'copy' : 'copies'} assigned ·{' '}
              {contents.length} {contents.length === 1 ? 'variant' : 'variants'}
            </Text>
            <Text style={styles.muted}>
              Copies stay in your collection. Removing them here only frees their binder assignment.
            </Text>
            <Feedback error message={loadError} />
            <Feedback error message={syncError} />
            {!!syncError && (
              <ActionButton secondary label="Retry saving binder counts" onPress={retrySync} />
            )}
            <ActionButton label="Add cards" disabled={!ready} onPress={() => setPicking(true)} />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title="No cards assigned yet"
            message="Use Add cards to choose owned copies for this binder."
          />
        }
        renderItem={({ item }) => (
          <BinderEntry
            key={item.entryId}
            entry={owned.get(item.entryId)}
            quantity={item.quantity}
            maximum={capacities.get(item.entryId) || 0}
            onChange={(quantity) => updateBinderQuantity(binder.id, item.entryId, quantity)}
          />
        )}
      />
      {picking && (
        <BinderCardPicker
          binder={binder}
          binders={binders}
          entries={entries}
          onSave={(entryId, quantity) => addToBinder(binder.id, entryId, quantity)}
          onClose={() => setPicking(false)}
        />
      )}
    </View>
  );
}

/** Guard copy/removal presses during writes and keep failures next to the affected card. */
function BinderEntry({ entry, quantity, maximum, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const variant = `${entry.condition} · ${FINISH_LABELS[entry.finish]}`;
  /** Persist the new binder total without changing the owned quantity. */
  async function save(nextQuantity) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await onChange(nextQuantity);
    } catch (failure) {
      setError(failure.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <CardRow card={entry.card}>
      <Text style={styles.muted}>
        {variant} · {entry.quantity} owned
      </Text>
      <View style={styles.row}>
        <Text accessibilityLiveRegion="polite" style={[styles.body, { flex: 1 }]}>
          In binder: {quantity}
        </Text>
        <ActionButton
          secondary
          label="−"
          accessibilityLabel={`Decrease binder quantity of ${entry.card.name}, ${variant}`}
          disabled={busy || quantity <= 1}
          onPress={() => save(quantity - 1)}
        />
        <ActionButton
          secondary
          label="+"
          accessibilityLabel={`Increase binder quantity of ${entry.card.name}, ${variant}`}
          disabled={busy || quantity >= maximum}
          onPress={() => save(quantity + 1)}
        />
      </View>
      <ActionButton
        secondary
        danger
        label="Remove from binder"
        disabled={busy}
        onPress={() => save(0)}
      />
      <Feedback error message={error} />
    </CardRow>
  );
}

/** Keep row spacing stable while binder counts or feedback change. */
function BinderSeparator() {
  return <View style={{ height: 12 }} />;
}
