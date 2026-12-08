/**
 * @file Composes the Collection, Binder, and Trade providers around the route tree so screens share
 * application state.
 */

import { BinderProvider } from '@/contexts/BinderContext';
import { CollectionProvider } from '@/contexts/CollectionContext';
import { TradeProvider } from '@/contexts/TradeContext';

/**
 * Provide collection, binder, and temporary trade state to children in one central composition.
 */
export default function AppProviders({ children }) {
  return (
    <CollectionProvider>
      <BinderProvider>
        <TradeProvider>{children}</TradeProvider>
      </BinderProvider>
    </CollectionProvider>
  );
}
