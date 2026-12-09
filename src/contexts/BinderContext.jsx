/**
 * @file Loads and persists binder names and owned-entry allocations. Serializes saves and reconciles
 * assignments when collection quantities change, without writing collection storage.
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
  addBinder,
  addCardsToBinder,
  BINDERS_KEY,
  parseBinders,
  reconcileBinders,
  setBinderQuantity,
} from '@/domain/binderRules';
import { useCollection, useCollectionActions } from '@/contexts/CollectionContext';

/** @type {import('react').Context<any>} */
const BinderContext = createContext(null);

/**
 * Hydrate binders and publish saved allocations, with collection-aware limits and reconciliation.
 */
export function BinderProvider({ children }) {
  const [binders, setBinders] = useState([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [syncError, setSyncError] = useState('');
  const { entries, ready: collectionReady } = useCollection();
  const { getSnapshot } = useCollectionActions();
  const saved = useRef([]);
  const loaded = useRef(false);
  const queue = useRef(Promise.resolve());
  const loadGeneration = useRef(0);

  /**
   * Hydrate binder names once, ignoring stale reads from retries or effect cleanup.
   */
  const load = useCallback(() => {
    // Hydrate once; ignore older reads when retried or unmounted.
    if (loaded.current) return Promise.resolve();
    const generation = ++loadGeneration.current;
    return AsyncStorage.getItem(BINDERS_KEY)
      .then((raw) => {
        if (generation !== loadGeneration.current) return;
        const records = parseBinders(raw);
        saved.current = records;
        loaded.current = true;
        setBinders(records);
        setReady(true);
        setLoadError('');
      })
      .catch(() => {
        if (generation !== loadGeneration.current) return;
        setLoadError(
          'Could not load your binders. Saved data has not been overwritten. Please retry.',
        );
      });
  }, []);
  useEffect(() => {
    void load();
    return () => {
      loadGeneration.current += 1;
    };
  }, [load]);

  /**
   * Serialize binder edits and read current ownership when each queued operation starts.
   * A failed write leaves the last saved records intact and does not block later operations.
   */
  const mutate = useCallback(
    (update, needsCollection = true) => {
      const operation = queue.current.then(async () => {
        if (!loaded.current) throw new Error('Wait for your saved binders to load first.');
        const snapshot = getSnapshot();
        if (needsCollection && !snapshot.ready)
          throw new Error('Wait for your saved collection to load first.');
        const next = update(saved.current, snapshot.entries);
        if (next === saved.current) return;
        try {
          await AsyncStorage.setItem(BINDERS_KEY, JSON.stringify({ version: 1, binders: next }));
        } catch {
          throw new Error('Could not save your binder changes. Please try again.');
        }
        saved.current = next;
        setBinders(next);
      });
      queue.current = operation.catch(() => {});
      return operation;
    },
    [getSnapshot],
  );

  /** Create a named binder without changing collection entries. */
  const createBinder = useCallback(
    (name) =>
      mutate((current) => {
        const id = `binder-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        return addBinder(current, name, id);
      }, false),
    [mutate],
  );

  /** Persist ownership-driven trimming; show a recoverable error when storage is unavailable. */
  const retrySync = useCallback(
    () =>
      mutate(reconcileBinders)
        .then(() => setSyncError(''))
        .catch(() =>
          setSyncError(
            'Binder counts reflect your collection, but could not be saved. Retry to save the updated assignments.',
          ),
        ),
    [mutate],
  );

  useEffect(() => {
    if (ready && collectionReady) void retrySync();
  }, [entries, ready, collectionReady, retrySync]);

  // Render current ownership limits even if saving automatic reconciliation needs a retry.
  const visibleBinders = useMemo(
    () => (collectionReady ? reconcileBinders(binders, entries) : binders),
    [binders, entries, collectionReady],
  );
  const value = useMemo(
    () => ({
      binders: visibleBinders,
      ready,
      loadError,
      syncError,
      retrySync,
      retryLoad: load,
      createBinder,
      addToBinder: (binderId, entryId, quantity) =>
        mutate((current, owned) => addCardsToBinder(current, binderId, entryId, quantity, owned)),
      updateBinderQuantity: (binderId, entryId, quantity) =>
        mutate((current, owned) => setBinderQuantity(current, binderId, entryId, quantity, owned)),
    }),
    [visibleBinders, ready, loadError, syncError, retrySync, load, createBinder, mutate],
  );
  return <BinderContext.Provider value={value}>{children}</BinderContext.Provider>;
}

/**
 * Read binder records, hydration/sync feedback, creation, and allocation actions.
 *
 * @returns Shared binder state and actions.
 * @throws If called outside BinderProvider.
 */
export function useBinders() {
  const context = useContext(BinderContext);
  if (!context) throw new Error('BinderProvider is missing.');
  return context;
}
