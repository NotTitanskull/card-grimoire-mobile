/**
 * @file Loads and persists binder names independently of cards. Protects hydration and serializes
 * creation so successful saves are displayed in order.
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
import { addBinder, BINDERS_KEY, parseBinders } from '@/domain/binderRules';

/** @type {import('react').Context<any>} */
const BinderContext = createContext(null);

/**
 * Hydrate binder names and publish creation actions that persist before updating the displayed
 * list.
 */
export function BinderProvider({ children }) {
  const [binders, setBinders] = useState([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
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
   * Validate and persist a new binder in the write queue before publishing it to the list.
   */
  const createBinder = useCallback((name) => {
    const operation = queue.current.then(async () => {
      if (!loaded.current) throw new Error('Wait for your saved binders to load first.');
      const id = `binder-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      const next = addBinder(saved.current, name, id);
      try {
        await AsyncStorage.setItem(BINDERS_KEY, JSON.stringify({ version: 1, binders: next }));
      } catch {
        throw new Error('Could not save the binder. Your name is still here; please try again.');
      }
      saved.current = next;
      setBinders(next);
    });
    queue.current = operation.catch(() => {});
    return operation;
  }, []);
  const value = useMemo(
    () => ({ binders, ready, loadError, retryLoad: load, createBinder }),
    [binders, ready, loadError, load, createBinder],
  );
  return <BinderContext.Provider value={value}>{children}</BinderContext.Provider>;
}

/**
 * Read binder records, load status, retry, and creation actions from the closest provider.
 *
 * @returns Shared binder state and actions.
 * @throws If called outside BinderProvider.
 */
export function useBinders() {
  const context = useContext(BinderContext);
  if (!context) throw new Error('BinderProvider is missing.');
  return context;
}
