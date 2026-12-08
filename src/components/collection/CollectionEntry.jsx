/**
 * @file One owned-variant row with quantity changes and confirmed removal. Uses stable collection
 * actions and memoization to skip unchanged parent renders.
 */

import { memo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import CardRow from '@/components/cards/CardRow';
import ActionButton from '@/components/common/ActionButton';
import Feedback from '@/components/common/Feedback';
import { useCollectionActions } from '@/contexts/CollectionContext';
import { FINISH_LABELS } from '@/domain/collectionRules';
import { styles } from '@/styles/theme';

/**
 * Show one ownership variant and its save/removal controls.
 * Memoization can skip parent renders when the entry object is unchanged.
 *
 * @param {{ entry: any }} props - The ownership entry, including its normalized card snapshot.
 */
function CollectionEntry({ entry }) {
  const { updateQuantity, remove } = useCollectionActions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const lock = useRef(false);

  /**
   * Guard repeated presses and show a storage/validation error if the requested ownership
   * action fails.
   */
  async function change(action) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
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
        {entry.condition} · {FINISH_LABELS[entry.finish]}
      </Text>
      {entry.purchasePriceMinor !== null && (
        <Text style={styles.muted}>
          Paid ${(entry.purchasePriceMinor / 100).toFixed(2)} USD per copy
        </Text>
      )}
      {(entry.favorite || entry.availableForTrade) && (
        <Text style={styles.muted}>
          {[entry.favorite && '★ Favorite', entry.availableForTrade && 'Available for trade']
            .filter(Boolean)
            .join(' · ')}
        </Text>
      )}
      <View style={styles.row}>
        <Text style={[styles.body, { flex: 1 }]}>Owned: {entry.quantity.toLocaleString()}</Text>
        <ActionButton
          secondary
          label="−"
          accessibilityLabel={`Decrease quantity of ${entry.card.name}`}
          disabled={busy || entry.quantity <= 1}
          onPress={() => change(() => updateQuantity(entry.id, entry.quantity - 1))}
        />
        <ActionButton
          secondary
          label="+"
          accessibilityLabel={`Increase quantity of ${entry.card.name}`}
          disabled={busy || entry.quantity >= 9999}
          onPress={() => change(() => updateQuantity(entry.id, entry.quantity + 1))}
        />
      </View>
      {confirming ? (
        <View style={{ gap: 10 }}>
          <Text style={styles.body}>Remove all {entry.quantity} copies from your collection?</Text>
          <View style={styles.row}>
            <ActionButton
              secondary
              label="Cancel"
              disabled={busy}
              onPress={() => setConfirming(false)}
            />
            <ActionButton
              secondary
              danger
              label="Confirm removal"
              busy={busy}
              onPress={() => change(() => remove(entry.id))}
            />
          </View>
        </View>
      ) : (
        <ActionButton
          secondary
          danger
          label="Remove card"
          disabled={busy}
          onPress={() => setConfirming(true)}
        />
      )}
      <Feedback error message={error} />
    </CardRow>
  );
}

export default memo(CollectionEntry);
