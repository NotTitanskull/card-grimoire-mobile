/**
 * @file In-memory giving/receiving draft shared across tabs. Provides draft actions without writing
 * collection storage; a full restart discards the draft.
 */

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { addGiving, addReceiving, changeTradeQuantity } from '@/domain/tradeRules';

/** @type {import('react').Context<any>} */
const TradeContext = createContext(null);

// A comparison is a temporary draft. These actions never write collection storage.

/**
 * Hold giving and receiving lines in memory and expose draft-only updates to descendant
 * screens.
 */
export function TradeProvider({ children }) {
  const [giving, setGiving] = useState([]);
  const [receiving, setReceiving] = useState([]);

  /**
   * Validate the receiving update before setting state so the picker can catch errors and
   * remain open.
   */
  const receive = useCallback(
    (card, details) => {
      // Validate outside the updater so the picker can show errors without closing.
      const next = addReceiving(receiving, card, details);
      setReceiving(next);
    },
    [receiving],
  );
  const value = useMemo(
    () => ({
      giving,
      receiving,
      addGiving: (entry) => setGiving((current) => addGiving(current, entry)),
      addReceiving: receive,
      changeGiving: (id, quantity, maximum) =>
        setGiving((current) => changeTradeQuantity(current, id, quantity, maximum)),
      changeReceiving: (id, quantity) =>
        setReceiving((current) => changeTradeQuantity(current, id, quantity)),
      removeGiving: (id) => setGiving((current) => current.filter((line) => line.id !== id)),
      removeReceiving: (id) => setReceiving((current) => current.filter((line) => line.id !== id)),
      clear: () => {
        setGiving([]);
        setReceiving([]);
      },
    }),
    [giving, receiving, receive],
  );
  return <TradeContext.Provider value={value}>{children}</TradeContext.Provider>;
}

/**
 * Read the shared in-memory comparison and its draft-only actions.
 *
 * @returns Giving/receiving lines and draft actions.
 * @throws If called outside TradeProvider.
 */
export function useTrade() {
  const context = useContext(TradeContext);
  if (!context) throw new Error('TradeProvider is missing.');
  return context;
}
