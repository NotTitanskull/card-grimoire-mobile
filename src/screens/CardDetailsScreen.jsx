/**
 * @file Card artwork and rules, including separate faces and owned-variant quantity controls. Reads
 * saved/cached card data before requesting Scryfall.
 */

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import CardArtwork from '@/components/cards/CardArtwork';
import ActionButton from '@/components/common/ActionButton';
import Feedback from '@/components/common/Feedback';
import { useCollection, useCollectionActions } from '@/contexts/CollectionContext';
import { FINISH_LABELS } from '@/domain/collectionRules';
import { getCard } from '@/services/scryfallApi';
import { colors, styles } from '@/styles/theme';

/**
 * Read the printing ID and give each selected card its own details component state.
 */
export default function CardDetailsScreen() {
  const params = useLocalSearchParams();
  const id = typeof params.id === 'string' ? params.id : '';
  return <CardDetailsContent key={id} id={id} />;
}

/**
 * Edit one owned condition/finish variant; removing its last copy requires confirmation.
 */
function OwnedQuantityControls({ entry }) {
  const { updateQuantity, remove } = useCollectionActions();
  const [busy, setBusy] = useState(false);
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  const variant = `${entry.condition} · ${FINISH_LABELS[entry.finish]}`;

  /**
   * Lock repeated presses while applying a quantity/removal action and display its result.
   */
  async function save(action) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      setConfirmRemoval(false);
      setMessage('Quantity saved.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  /**
   * Request confirmation at quantity one; otherwise save a one-copy reduction.
   */
  function subtract() {
    if (entry.quantity === 1) {
      setConfirmRemoval(true);
      setError('');
      setMessage('');
    } else void save(() => updateQuantity(entry.id, entry.quantity - 1));
  }
  return (
    <View style={{ gap: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14 }}>
      <Text style={styles.body}>{variant}</Text>
      {entry.purchasePriceMinor !== null && (
        <Text style={styles.muted}>
          Paid ${(entry.purchasePriceMinor / 100).toFixed(2)} USD per copy
        </Text>
      )}
      <View style={styles.row}>
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.body, { flex: 1, fontWeight: '700' }]}
        >
          Owned: {entry.quantity.toLocaleString()}
        </Text>
        <ActionButton
          secondary
          label="−"
          accessibilityLabel={`Remove one copy of ${entry.card.name}, ${variant}`}
          disabled={busy}
          onPress={subtract}
        />
        <ActionButton
          secondary
          label="+"
          accessibilityLabel={`Add one copy of ${entry.card.name}, ${variant}`}
          disabled={busy || entry.quantity >= 9999}
          onPress={() => save(() => updateQuantity(entry.id, entry.quantity + 1))}
        />
      </View>
      {confirmRemoval && (
        <View style={{ gap: 10 }}>
          <Text style={styles.body}>
            Remove your last {variant.toLowerCase()} copy from the collection?
          </Text>
          <ActionButton
            secondary
            label="Keep copy"
            disabled={busy}
            onPress={() => setConfirmRemoval(false)}
          />
          <ActionButton
            secondary
            danger
            label="Remove last copy"
            busy={busy}
            onPress={() => save(() => remove(entry.id))}
          />
        </View>
      )}
      <Feedback error message={error} />
      <Feedback message={message} />
    </View>
  );
}

/**
 * Resolve one printing from hydrated storage/cache or Scryfall and display its rules, faces,
 * and ownership.
 */
function CardDetailsContent({ id }) {
  const { entries, ready, loadError } = useCollection();
  const { findCard, cacheCards, add } = useCollectionActions();
  const [card, setCard] = useState(() => findCard(id));
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [face, setFace] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    if (!ready && !loadError) return () => controller.abort();
    // Hydrate device storage before fetching, so saved card details also open offline.
    Promise.resolve()
      .then(() => findCard(id) || getCard(id, controller.signal))
      .then((result) => {
        if (!controller.signal.aborted) {
          cacheCards([result]);
          setCard(result);
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, [id, attempt, cacheCards, findCard, ready, loadError]);

  /**
   * Add one default ownership copy through the persistent collection action and report save
   * failures.
   */
  async function handleAdd() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await add(card);
      setMessage(`Added one copy of ${card.name}. Saved on this device.`);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  if (!card)
    return (
      <View style={[styles.page, styles.content]}>
        {error ? (
          <>
            <Feedback error message={error} />
            <ActionButton
              label="Try again"
              onPress={() => {
                setError('');
                setAttempt((value) => value + 1);
              }}
            />
          </>
        ) : (
          <ActivityIndicator
            size="large"
            color={colors.gold}
            accessibilityLabel="Loading card details"
          />
        )}
      </View>
    );
  const ownedEntries = entries.filter((entry) => entry.card.id === id);
  const owned = ownedEntries.reduce((sum, entry) => sum + entry.quantity, 0);
  const hasSeparateFaces = card.faces.length > 1 && card.faces[0].image !== card.faces[1].image;
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>
        {card.setCode.toUpperCase()} · #{card.collectorNumber} · {card.rarity.toUpperCase()}
      </Text>
      <Text accessibilityRole="header" style={styles.title}>
        {card.name}
      </Text>
      <CardArtwork card={card} face={face} style={local.art} />
      {hasSeparateFaces && (
        <ActionButton
          secondary
          label="Show other face"
          onPress={() => {
            setFace((value) => (value === 0 ? 1 : 0));
          }}
        />
      )}
      <View style={styles.panel}>
        <Text style={styles.heading}>{card.typeLine}</Text>
        {!!card.manaCost && <Text style={styles.body}>Mana cost: {card.manaCost}</Text>}
        {card.faces.map((item, index) => (
          <View key={`${item.name}-${index}`} style={{ gap: 8 }}>
            {card.faces.length > 1 && <Text style={styles.heading}>{item.name}</Text>}
            <Text style={styles.body}>{item.text || 'This card has no rules text.'}</Text>
            {!!item.power && (
              <Text style={styles.body}>
                Power / toughness: {item.power} / {item.toughness}
              </Text>
            )}
            {!!item.loyalty && <Text style={styles.body}>Loyalty: {item.loyalty}</Text>}
          </View>
        ))}
        <Text style={styles.muted}>
          {card.setName} · {card.rarity}
        </Text>
      </View>
      <View style={styles.panel}>
        <Text style={styles.heading}>In your collection: {ready ? owned : '…'}</Text>
        {ownedEntries.map((entry) => (
          <OwnedQuantityControls key={entry.id} entry={entry} />
        ))}
        {ready && ownedEntries.length === 0 && (
          <ActionButton label="Add to Collection" busy={busy} onPress={handleAdd} />
        )}
        <Feedback message={message} />
        <Feedback error message={error || loadError} />
      </View>
      <Text style={styles.muted}>Card data and artwork provided by Scryfall.</Text>
    </ScrollView>
  );
}
const local = StyleSheet.create({
  art: {
    width: '100%',
    maxWidth: 330,
    aspectRatio: 488 / 680,
    alignSelf: 'center',
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
});
