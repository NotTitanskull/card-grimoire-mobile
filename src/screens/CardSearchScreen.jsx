/**
 * @file Three-step card picker: search names, choose a paper printing, and enter collection or
 * receiving details. Coordinates requests and saves.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import CardArtwork from '@/components/cards/CardArtwork';
import CardInventoryForm from '@/components/cards/CardInventoryForm';
import CardSearchDrawer from '@/components/layout/CardSearchDrawer';
import ActionButton from '@/components/common/ActionButton';
import EmptyState from '@/components/common/EmptyState';
import Feedback from '@/components/common/Feedback';
import { useTrade } from '@/contexts/TradeContext';
import { useCollection, useCollectionActions } from '@/contexts/CollectionContext';
import { FINISH_LABELS } from '@/domain/collectionRules';
import { getCardPrintings, searchCards } from '@/services/scryfallApi';
import { colors, styles } from '@/styles/theme';

/**
 * Read search/purpose route parameters and reset the lookup flow when those parameters change.
 */
export default function CardSearchScreen() {
  const params = useLocalSearchParams();
  const initialQuery = typeof params.q === 'string' ? params.q : '';
  const purpose = params.purpose === 'receive' ? 'receive' : 'collection';
  return (
    <CardLookup key={`${purpose}-${initialQuery}`} initialQuery={initialQuery} purpose={purpose} />
  );
}

/**
 * Own search/printing/form state for one query and purpose; only the active request may publish
 * results.
 */
function CardLookup({ initialQuery, purpose }) {
  const [query, setQuery] = useState(initialQuery);
  const [submitted, setSubmitted] = useState('');
  const [cards, setCards] = useState([]);
  const [total, setTotal] = useState(0);
  const [searchPage, setSearchPage] = useState(1);
  const [searchMore, setSearchMore] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);
  const [printings, setPrintings] = useState([]);
  const [printingPage, setPrintingPage] = useState(0);
  const [printingMore, setPrintingMore] = useState(false);
  const [printing, setPrinting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(null);
  const list = useRef(null);
  const { addReceiving } = useTrade();
  const { ready, loadError } = useCollection();
  const { cacheCards, add } = useCollectionActions();
  useEffect(() => () => active.current?.abort(), []);

  /**
   * Abort the prior request, clear errors, dismiss the keyboard, and mark the new request busy.
   */
  function beginRequest() {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setError('');
    setBusy(true);
    Keyboard.dismiss();
    return controller;
  }

  /**
   * Cancel printing work and return to name results without discarding the submitted search.
   */
  function backToResults() {
    active.current?.abort();
    setBusy(false);
    setError('');
    setSelectedCard(null);
    setPrinting(null);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }

  /**
   * Run a new name search or append the next page, ignoring results from canceled requests.
   *
   * @param more - Whether to append the next page of the submitted query.
   */
  async function handleSearch(more = false) {
    const text = more ? submitted : query.trim();
    if (!text) {
      setError('Enter a card name before searching.');
      return;
    }
    const controller = beginRequest();
    const page = more ? searchPage + 1 : 1;
    if (!more) {
      setSubmitted(text);
      setCards([]);
      setSearchMore(false);
    }
    try {
      const result = await searchCards(text, page, controller.signal);
      if (controller.signal.aborted) return;
      cacheCards(result.cards);
      setCards((current) => (more ? [...current, ...result.cards] : result.cards));
      setTotal(result.total);
      setSearchPage(page);
      setSearchMore(result.hasMore);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message);
    } finally {
      if (active.current === controller) setBusy(false);
    }
  }

  /**
   * Load or append paper printings for the selected Oracle identity.
   *
   * @param card - Selected normalized name-search result.
   * @param more - Whether to append the next printing page.
   */
  async function loadPrintings(card, more = false) {
    const controller = beginRequest();
    const page = more ? printingPage + 1 : 1;
    if (!more) {
      setSelectedCard(card);
      setPrintings([]);
      setPrintingPage(0);
      setPrintingMore(false);
      list.current?.scrollToOffset({ offset: 0, animated: false });
    }
    try {
      const result = await getCardPrintings(card.oracleId, page, controller.signal);
      if (controller.signal.aborted) return;
      cacheCards(result.cards);
      setPrintings((current) => (more ? [...current, ...result.cards] : result.cards));
      setPrintingPage(page);
      setPrintingMore(result.hasMore);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message);
    } finally {
      if (active.current === controller) setBusy(false);
    }
  }

  /**
   * Select an exact printing and move to its ownership/receiving form.
   */
  function choosePrinting(card) {
    setError('');
    setPrinting(card);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }

  /**
   * Save collection ownership or update the receiving draft, then leave the picker only after
   * success.
   *
   * @param details - Validated values from CardInventoryForm.
   */
  async function save(details) {
    if (purpose === 'receive') addReceiving(printing, details);
    else await add(printing, details);
    if (router.canGoBack()) router.back();
    else router.replace(purpose === 'receive' ? '/trade' : '/collection');
  }
  const step = printing ? 3 : selectedCard ? 2 : 1;
  const title =
    step === 1
      ? 'Find a card'
      : step === 2
        ? 'Choose a printing'
        : purpose === 'receive'
          ? 'Receiving details'
          : 'Collection details';
  const results = step === 1 ? cards : step === 2 ? printings : [];
  return (
    <CardSearchDrawer
      title={title}
      subtitle={`Step ${step} of 3`}
      icon={step === 1 ? 'search' : step === 2 ? 'layers' : 'tune'}
      busy={saving}
    >
      <FlatList
        ref={list}
        style={[styles.page, { backgroundColor: colors.drawer }]}
        contentContainerStyle={styles.content}
        data={results}
        keyExtractor={(card) => card.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              step === 1
                ? `Choose card ${item.name}`
                : `Choose printing ${item.setName}, number ${item.collectorNumber}`
            }
            disabled={busy}
            onPress={() => (step === 1 ? loadPrintings(item) : choosePrinting(item))}
            style={({ pressed }) => [
              styles.panel,
              { flexDirection: 'row', alignItems: 'center', gap: 12 },
              pressed && { opacity: 0.7 },
            ]}
          >
            {step === 2 && <CardArtwork card={item} thumbnail style={{ width: 48, height: 67 }} />}
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={styles.body}>{item.name}</Text>
              <Text style={styles.muted}>
                {item.setName} · {item.setCode.toUpperCase()} · #{item.collectorNumber}
              </Text>
              {step === 2 && (
                <Text style={styles.muted}>
                  Finishes: {item.finishes.map((finish) => FINISH_LABELS[finish]).join(', ')}
                </Text>
              )}
            </View>
            <MaterialIcons name="chevron-right" size={24} color={colors.gold} />
          </Pressable>
        )}
        ListHeaderComponent={
          <View style={{ gap: 16 }}>
            {step === 1 && (
              <>
                <Text style={styles.muted}>Search card names</Text>
                <TextInput
                  style={styles.input}
                  accessibilityLabel="Card name or Scryfall query"
                  placeholder="For example, Sol Ring"
                  placeholderTextColor={colors.muted}
                  value={query}
                  onChangeText={setQuery}
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  onSubmitEditing={() => handleSearch()}
                />
                <ActionButton label="Search" busy={busy} onPress={() => handleSearch()} />
                {!busy && cards.length > 0 && (
                  <Text accessibilityLiveRegion="polite" style={styles.muted}>
                    {total.toLocaleString()} matches · {cards.length.toLocaleString()} shown
                  </Text>
                )}
              </>
            )}
            {step === 2 && (
              <>
                <ActionButton secondary label="Back to results" onPress={backToResults} />
                <Text style={styles.heading}>{selectedCard.name}</Text>
              </>
            )}
            {step < 3 && <Feedback error message={error} />}
            {step === 2 && !!error && (
              <ActionButton
                secondary
                label="Retry loading printings"
                disabled={busy}
                onPress={() => loadPrintings(selectedCard, printingPage > 0)}
              />
            )}
            {step === 3 && (
              <>
                {purpose === 'collection' && <Feedback error message={loadError} />}
                {purpose === 'collection' && !ready && (
                  <Text style={styles.muted}>Waiting for your saved collection to load.</Text>
                )}
                <CardInventoryForm
                  key={printing.id}
                  purpose={purpose}
                  card={printing}
                  onSave={save}
                  onBusy={setSaving}
                  onBack={() => {
                    setPrinting(null);
                    setError('');
                    list.current?.scrollToOffset({ offset: 0, animated: false });
                  }}
                />
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          step === 3 ? null : busy ? (
            <ActivityIndicator
              color={colors.gold}
              accessibilityLabel={step === 1 ? 'Searching cards' : 'Loading printings'}
            />
          ) : error ? null : step === 1 ? (
            <EmptyState
              title={submitted ? 'No cards found' : 'Find your next card'}
              message={
                submitted
                  ? 'Try a different name or a broader search.'
                  : 'Search for a card, choose the exact printing, then enter your ownership details.'
              }
            />
          ) : (
            <EmptyState
              title="No paper printings found"
              message="Return to the results and choose a different card."
            />
          )
        }
        ListFooterComponent={
          step < 3 && results.length > 0 && (step === 1 ? searchMore : printingMore) ? (
            <ActionButton
              secondary
              label={step === 1 ? 'Load more cards' : 'Load more printings'}
              busy={busy}
              onPress={() => (step === 1 ? handleSearch(true) : loadPrintings(selectedCard, true))}
            />
          ) : null
        }
      />
    </CardSearchDrawer>
  );
}
