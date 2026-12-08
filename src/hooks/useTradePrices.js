/**
 * @file React hook fetching prices for the distinct printing IDs in a trade. Handles cancellation,
 * loading/error state, and retry without refetching for quantity-only changes.
 */

import { useEffect, useState } from 'react';
import { getPrintingPrices } from '@/services/scryfallApi';

/**
 * Synchronize market prices with the distinct printing IDs and retry attempt, canceling
 * obsolete requests.
 *
 * @param lines - Current giving and receiving lines; quantity-only changes retain the same
 *   request key.
 * @returns Current prices, loading status, error text, and a retry action.
 */
export default function useTradePrices(lines) {
  const ids = [...new Set(lines.map((line) => line.card.id))].sort().join(',');
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: '', prices: {}, error: '' });
  const key = `${ids}|${attempt}`;
  useEffect(() => {
    if (!ids) return;
    const controller = new AbortController();
    getPrintingPrices(ids.split(','), controller.signal)
      .then((prices) => {
        if (!controller.signal.aborted) setResult({ key, prices, error: '' });
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setResult({ key, prices: {}, error: failure.message });
      });
    return () => controller.abort();
  }, [ids, key]);
  return {
    prices: result.key === key ? result.prices : {},
    loading: !!ids && result.key !== key,
    error: ids && result.key === key ? result.error : '',
    retry: () => setAttempt((value) => value + 1),
  };
}
