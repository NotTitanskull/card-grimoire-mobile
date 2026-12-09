/**
 * @file Loads and persists collection entries in AsyncStorage. Serializes writes, protects hydration,
 * caches card snapshots, and separates state/action subscriptions.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  addCard,
  COLLECTION_KEY,
  parseCollection,
  removeCard,
  setQuantity,
} from '@/domain/collectionRules';

/** @type {import('react').Context<any>} */
const CollectionContext = createContext(null);

/** @type {import('react').Context<any>} */
const CollectionActionsContext = createContext(null);

/**
 * Hydrate versioned local entries and publish state separately from stable, save-before-display
 * actions.
 */
export function CollectionProvider({ children }) {
  const [entries, setEntries] = useState([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const entriesRef = useRef([]);
  const readyRef = useRef(false);
  const queue = useRef(Promise.resolve());
  const cache = useRef(new Map());

  const loadGeneration = useRef(0);

  /**
   * Hydrate once or retry after failure; generation checks ignore superseded or unmounted
   * reads.
   */
  const load = useCallback(() => {
    // Hydrate once; ignore older reads when retried or unmounted.
    if (readyRef.current) return Promise.resolve();
    const generation = ++loadGeneration.current;
    return AsyncStorage.getItem(COLLECTION_KEY)
      .then((raw) => {
        if (generation !== loadGeneration.current) return;
        const records = parseCollection(raw);
        entriesRef.current = records;
        setEntries(records);
        readyRef.current = true;
        setReady(true);
        setLoadError('');
      })
      .catch(() => {
        if (generation !== loadGeneration.current) return;
        setLoadError(
          'Your saved collection could not be opened. It has not been overwritten. Retry to load it.',
        );
      });
  }, []);
  useEffect(() => {
    void load();
    return () => {
      loadGeneration.current += 1;
    };
  }, [load]);

  // Serialize writes and show changes only after storage confirms success.

  /**
   * Serialize transformations against the latest entries and publish only after AsyncStorage
   * confirms the save.
   *
   * @param update - Pure function transforming the latest entries array.
   * @returns A promise that rejects if loading, validation, or saving fails.
   */
  const mutate = useCallback((update) => {
    const operation = queue.current.then(async () => {
      if (!readyRef.current) throw new Error('Wait for your saved collection to load first.');
      const next = update(entriesRef.current);
      try {
        await AsyncStorage.setItem(COLLECTION_KEY, JSON.stringify({ version: 1, entries: next }));
      } catch {
        throw new Error(
          'Could not save the change. Your collection is unchanged. Free some device storage and try again.',
        );
      }
      entriesRef.current = next;
      setEntries(next);
    });
    queue.current = operation.catch(() => {});
    return operation;
  }, []);

  /**
   * Retain fetched card snapshots in memory for later details navigation.
   */
  const cacheCards = useCallback((cards) => {
    for (const card of cards) cache.current.set(card.id, card);
  }, []);

  /**
   * Find a snapshot in the latest owned entries first, then the temporary request cache.
   */
  const findCard = useCallback(
    (id) => entriesRef.current.find((entry) => entry.card.id === id)?.card || cache.current.get(id),
    [],
  );

  /**
   * Read current ownership inside queued binder writes, avoiding a stale rendered snapshot.
   * @returns Latest entries and hydration readiness; callers must not mutate these entries.
   */
  const getSnapshot = useCallback(
    () => ({ entries: entriesRef.current, ready: readyRef.current }),
    [],
  );

  // Action-only consumers do not subscribe to every inventory change.
  const actions = useMemo(
    () => ({
      retryLoad: load,
      getSnapshot,
      cacheCards,
      findCard,
      add: (card, details = {}) => mutate((current) => addCard(current, card, details)),
      updateQuantity: (id, quantity) => mutate((current) => setQuantity(current, id, quantity)),
      remove: (id) => mutate((current) => removeCard(current, id)),
    }),
    [load, cacheCards, findCard, mutate, getSnapshot],
  );
  const state = useMemo(() => ({ entries, ready, loadError }), [entries, ready, loadError]);

  return (
    <CollectionActionsContext.Provider value={actions}>
      <CollectionContext.Provider value={state}>{children}</CollectionContext.Provider>
    </CollectionActionsContext.Provider>
  );
}

/**
 * Subscribe to collection entries, readiness, and load errors.
 *
 * @returns Current collection state.
 * @throws If called outside CollectionProvider.
 */
export function useCollection() {
  const context = useContext(CollectionContext);
  if (!context) throw new Error('CollectionProvider is missing.');
  return context;
}

/**
 * Read stable collection commands without subscribing to inventory changes.
 *
 * @returns Retry, latest-snapshot, card-cache, add, quantity-update, and removal actions.
 * @throws If called outside CollectionProvider.
 */
export function useCollectionActions() {
  const context = useContext(CollectionActionsContext);
  if (!context) throw new Error('CollectionProvider is missing.');
  return context;
}
