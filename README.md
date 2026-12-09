# Card Grimoire Mobile

A smaller React Native version of Card Grimoire for the Mobile Application Development final project. Uses Expo SDK 58, Expo Router, Scryfall, and AsyncStorage. The Vue app and all Firebase/Firestore configuration and data are untouched. This mobile app does not connect to Firestore.

## Run

Use Node 24 LTS (the existing Node 24.20.0 installation is suitable).

```sh
npm install
npx expo start
```

Scan the QR code with Expo Go on the same Wi-Fi network. Save code changes in Rider; press `r` in the Expo terminal if Fast Refresh does not pick them up. Restart the server after installing packages or changing app configuration.

For a browser preview: `npx expo start --web`. The browser collection is separate from the collection on your phone. Uninstalling Expo Go or clearing its storage may remove locally saved data. The collection is not backed up or synchronized to the cloud.

## What works

- Home dashboard with collection totals and suggested search names.
- Add-card drawer mirrors the Vue flow: Find a card (step 1), Choose a printing (step 2), Collection details (step 3). Search cards and paginate both matches and paper printings.
- Save quantity, condition, an available finish, optional USD purchase price, favorite, and available-for-trade status. The flags are saved ownership metadata.
- View card artwork, mana cost, rules, set, rarity, and both faces where applicable.
- While viewing an owned card, + and − change the quantity of its selected condition/finish variant. Removing its last copy requires confirmation. Changes persist and appear in Collection immediately.
- Add a printing to the collection; matching ownership details merge quantities while different variants stay separate. Existing local entries load with defaults for the new ownership fields.
- Filter and sort the collection, change quantities, and confirm removal.
- Collection changes persist locally and are shown only after a successful save. Form values remain available if saving fails.
- Artwork uses Expo Image with native application-identification headers, memory/disk caching, fallback sources, loading feedback, and retry controls. Browser requests keep their normal browser identity.
- Loading, empty, network-error, timeout, missing-artwork, and storage-error states.
- Collection includes a Cards / Binders switch. Create and open named binders, then use Add cards to select owned variants and quantities. Edit quantities or remove assignments inside a binder. Copies remain in the collection and can be allocated only once across binders. Binder tiles show live copy totals; names and assignments persist locally.
- Home, Collection, and Trade bottom navigation; the Collection floating + opens the add-card search flow. Card search slides up as a bottom drawer with a visible drag handle and native swipe dismissal; the browser preview supports closing, backdrop dismissal, Escape, and dragging the handle. Card details support back navigation.

Trade comparison includes giving from owned entries, receiving through the card picker, quantities, and Scryfall USD estimates. Draft selections remain in memory across navigation, reset on restart, and never change inventory. Confirmation and history are not implemented in this step.

No login, trade completion/history, localization, or Firestore integration is included. Card images may need an internet connection even when the collection's saved text is available offline.

## Project structure and naming

React does not require this application folder structure. This project uses a small, consistent organization by responsibility. Expo Router controls the filenames inside `src/app`; everything else follows our project conventions.

```text
src/
  app/                  Routes and navigation only
    (tabs)/             Home, Collection, and Trade tabs
    card/[id].jsx       Card details route with a dynamic ID
    _layout.jsx         Root navigator
    search.jsx          Add-card / receiving drawer route
    +not-found.jsx      Unmatched route handling
  screens/              Complete page components
  components/
    binders/            Binder overview, contents, card picker, and creation dialog
    cards/              Card artwork, rows, and inventory form
    collection/         Collection entry controls and view switch
    common/             ActionButton, EmptyState, Feedback
    layout/             Card search drawer and heading
    trade/              Owned-card picker for the giving side
  contexts/             Shared state providers and their access hooks
    AppProviders.jsx    Provider composition used by the root layout
  domain/               Pure data validation and collection/trade rules
  hooks/                React hooks, including useTradePrices
  services/             External API requests: scryfallApi.js
  styles/               Shared theme and styles
  utils/                Pure helpers: cardImageSources.js

tests/                  Node tests matching domain/service/helper filenames
assets/                 App icons and splash assets
```

### Naming conventions explained

These names have three sources: JavaScript style, React component/hook conventions, and Expo Router route syntax. The folder organization outside `src/app` is our project choice.

| Pattern                                  | Meaning and example                                                                                                                                                                                                                 |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PascalCase`                             | Each word starts with a capital: `CardInventoryForm`. Used for component, screen, and provider names and their matching files. React component identifiers begin with a capital so JSX can distinguish them from built-in elements. |
| `camelCase`                              | The first word starts lowercase; later words start uppercase: `purchasePriceMinor`, `scryfallApi.js`. Used for ordinary functions, variables, and logic modules.                                                                    |
| `UPPER_SNAKE_CASE`                       | Capital words separated by underscores: `COLLECTION_KEY`, `FINISH_LABELS`. Marks shared constants by convention; `const` provides the language-level binding rule.                                                                  |
| `.js`                                    | A JavaScript module, normally logic or shared values here. React can also use `.js` for JSX, but our convention keeps rendered UI in `.jsx`.                                                                                        |
| `.jsx`                                   | JavaScript containing JSX, the `<View>...</View>` markup used to describe component output. This is still JavaScript.                                                                                                               |
| `.web.jsx`                               | The browser implementation of a component. The extensionless import selects it on web and selects the base `.jsx` implementation on native.                                                                                         |
| `.test.mjs`                              | A Node test file. `.mjs` explicitly uses JavaScript ES-module `import`/`export` syntax; `.test` identifies its testing role.                                                                                                        |
| `use...`                                 | A React hook, such as `useCollection` or `useTradePrices`. Hooks read or compose React state/context/lifecycle behavior; call them at the top level of a component or another hook.                                                 |
| `...Screen` / `...Panel`                 | Our distinction between a whole page (`HomeScreen`) and a section inside a page (`BindersPanel`). These suffixes have no special React behavior.                                                                                    |
| `...Context` / `...Provider`             | A context is a shared React data channel. A provider supplies its value to descendants. The context files also expose hooks so screens can read the channel.                                                                        |
| `...Rules`                               | Pure validation and data transformations, such as `collectionRules.js`. These modules do not render UI, fetch data, or write storage.                                                                                               |
| `handle...` / `on...`                    | `handleSearch` implements an event response. An `onSave` prop is a callback supplied by the parent. These are naming conventions, not magic keywords.                                                                               |
| `...Ref`                                 | A persistent mutable reference, such as `entriesRef`. Updating `.current` does not itself trigger a render; state updates do. The suffix is descriptive, not required.                                                              |
| `...Minor` / `...Cents`                  | An integer money amount in the currency's smaller unit. `purchasePriceMinor: 450` means USD $4.50, avoiding decimal arithmetic errors.                                                                                              |
| `@/` in imports                          | Our alias for `src/`: `@/components/cards/CardArtwork`. It avoids long `../../` paths. It is unrelated to the `@card-grimoire/...` AsyncStorage key prefix.                                                                         |
| `./` / `../` in imports                  | Relative to the current file: `./` means the same folder and `../` means its parent. Pure logic/tests retain explicit `.js` imports for Node.                                                                                       |
| `_layout.jsx`                            | Expo Router's navigator/layout file for that directory, not a normal page. The root layout owns the stack; the tab-group layout owns the bottom tabs.                                                                               |
| `(tabs)`                                 | An Expo Router route group. Parentheses group routes without adding `tabs` to the URL. Its layout makes those routes tabs.                                                                                                          |
| `index.jsx`                              | The default route of its directory. Inside `(tabs)` it maps to `/`, our Home screen.                                                                                                                                                |
| `[id].jsx`                               | A dynamic route segment. `/card/abc` supplies `id = 'abc'`; the real app uses the printing ID to resolve the card.                                                                                                                  |
| `+not-found.jsx`                         | Expo Router's fallback for paths that do not match a route. The `+` marks a special router file, not a naming style for ordinary components.                                                                                        |
| `q` / `purpose`                          | Our search-route parameters. `q` supplies initial query text; `purpose=receive` changes the picker destination to the trade draft.                                                                                                  |
| `@file`, `@param`, `@returns`, `@throws` | JSDoc tags for a file's role, function inputs, returned values, and failure conditions. They document code; they do not execute it or perform runtime validation.                                                                   |

`export default` exposes a file's main component; `export function` and `export const` expose named members imported with braces. The tiny route files use `export { default } from ...` to forward a screen without duplicating it. A filename does not itself create a class.

Our formatting convention is two spaces, single quotes, semicolons, trailing commas, and a 100-character target width. `npm run format` applies it; `npm run format:check` checks it.

References: [React components](https://react.dev/learn/your-first-component), [Expo Router notation](https://docs.expo.dev/router/basics/notation/), and [JSDoc comments](https://jsdoc.app/about-getting-started).

### Every maintained code file and its purpose

#### Routes and navigation

| File                                                             | Purpose                                                                                                                          |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [src/app/_layout.jsx](src/app/_layout.jsx)                       | Root navigation and application-wide providers. Configures the stack, search sheet, status bar, and card-details screen.         |
| [src/app/(tabs)/_layout.jsx](<src/app/(tabs)/_layout.jsx>)       | Bottom-tab navigation for Home, Collection, and Trade. Defines labels, icons, colors, and safe-area spacing.                     |
| [src/app/(tabs)/index.jsx](<src/app/(tabs)/index.jsx>)           | Home route (/). Re-exports HomeScreen so route registration stays separate from page implementation.                             |
| [src/app/(tabs)/collection.jsx](<src/app/(tabs)/collection.jsx>) | Collection route (/collection). Re-exports CollectionScreen, which contains the Cards/Binders switch.                            |
| [src/app/(tabs)/trade.jsx](<src/app/(tabs)/trade.jsx>)           | Trade route (/trade). Re-exports TradeScreen for the temporary trade comparison.                                                 |
| [src/app/search.jsx](src/app/search.jsx)                         | Search route (/search). Re-exports CardSearchScreen; route parameters select the initial query and collection/receiving purpose. |
| [src/app/card/[id].jsx](src/app/card/[id].jsx)                   | Card-details route (/card/:id). Re-exports CardDetailsScreen, which reads the selected printing ID from route parameters.        |
| [src/app/+not-found.jsx](src/app/+not-found.jsx)                 | Fallback for unmatched routes. Shows a missing-page message and a button returning to Home.                                      |

#### Screens

| File                                                                   | Purpose                                                                                                                                        |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| [src/screens/HomeScreen.jsx](src/screens/HomeScreen.jsx)               | Home dashboard with owned-copy and printing totals, collection navigation, and suggested search names.                                         |
| [src/screens/CollectionScreen.jsx](src/screens/CollectionScreen.jsx)   | Collection page with Cards/Binders switching, deferred name filtering, sorting, totals, and navigation to the add-card drawer.                 |
| [src/screens/CardSearchScreen.jsx](src/screens/CardSearchScreen.jsx)   | Three-step card picker: search names, choose a paper printing, and enter collection or receiving details. Coordinates requests and saves.      |
| [src/screens/CardDetailsScreen.jsx](src/screens/CardDetailsScreen.jsx) | Card artwork and rules, including separate faces and owned-variant quantity controls. Reads saved/cached card data before requesting Scryfall. |
| [src/screens/TradeScreen.jsx](src/screens/TradeScreen.jsx)             | Giving/receiving comparison with owned-quantity limits and finish-specific USD estimates. Draft actions do not modify collection storage.      |

#### Reusable components

| File                                                                                                     | Purpose                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [src/components/binders/BindersPanel.jsx](src/components/binders/BindersPanel.jsx)                       | Binder overview with live assigned-copy totals, creation, and navigation to collection-backed contents.                                             |
| [src/components/binders/BinderContents.jsx](src/components/binders/BinderContents.jsx)                   | Shows assigned owned variants, copy controls, removal, and access to the card picker.                                                               |
| [src/components/binders/BinderCardPicker.jsx](src/components/binders/BinderCardPicker.jsx)               | Filters unassigned owned copies, collects quantity, and preserves values when saving fails.                                                         |
| [src/components/binders/CreateBinderDialog.jsx](src/components/binders/CreateBinderDialog.jsx)           | Binder-name dialog with validation feedback and a guarded asynchronous save. Keeps the entered name when saving fails.                              |
| [src/components/cards/CardArtwork.jsx](src/components/cards/CardArtwork.jsx)                             | Shared Expo Image artwork display. Tries fallback URLs, caches images, shows loading/retry states, and identifies native requests.                  |
| [src/components/cards/CardInventoryForm.jsx](src/components/cards/CardInventoryForm.jsx)                 | Ownership/receiving form for quantity, condition, and finish. Collection mode also captures purchase price, favorite, and trade availability.       |
| [src/components/cards/CardRow.jsx](src/components/cards/CardRow.jsx)                                     | Reusable card summary linking to details. Optional children supply controls such as ownership quantities and removal actions.                       |
| [src/components/collection/CollectionEntry.jsx](src/components/collection/CollectionEntry.jsx)           | One owned-variant row with quantity changes and confirmed removal. Uses stable collection actions and memoization to skip unchanged parent renders. |
| [src/components/collection/CollectionViewSwitch.jsx](src/components/collection/CollectionViewSwitch.jsx) | Accessible Cards/Binders selector. Reports the requested view to CollectionScreen rather than owning collection data.                               |
| [src/components/common/ActionButton.jsx](src/components/common/ActionButton.jsx)                         | Shared button with consistent appearance, disabled/busy states, optional danger styling, and accessibility labels.                                  |
| [src/components/common/EmptyState.jsx](src/components/common/EmptyState.jsx)                             | Reusable explanatory panel for empty lists or unavailable content, with optional action children.                                                   |
| [src/components/common/Feedback.jsx](src/components/common/Feedback.jsx)                                 | Success/error message display with live accessibility feedback. Renders nothing when the message is empty.                                          |
| [src/components/layout/CardSearchDrawer.jsx](src/components/layout/CardSearchDrawer.jsx)                 | Native search-sheet contents: visible handle, heading, close button, and body. Native dragging/presentation comes from the root stack.              |
| [src/components/layout/CardSearchDrawer.web.jsx](src/components/layout/CardSearchDrawer.web.jsx)         | Browser-specific search drawer with animation, backdrop dismissal, Escape handling, focus trapping, and pointer dragging.                           |
| [src/components/layout/DrawerHeading.jsx](src/components/layout/DrawerHeading.jsx)                       | Shared search-drawer title, step subtitle, and icon used by both native and browser drawer implementations.                                         |
| [src/components/trade/TradeGivingPicker.jsx](src/components/trade/TradeGivingPicker.jsx)                 | Modal for filtering and selecting owned variants to give. Hides already-selected entries and passes the selected entry to TradeContext.             |

#### Shared state

| File                                                                     | Purpose                                                                                                                                                        |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [src/contexts/AppProviders.jsx](src/contexts/AppProviders.jsx)           | Composes the Collection, Binder, and Trade providers around the route tree so screens share application state.                                                 |
| [src/contexts/CollectionContext.jsx](src/contexts/CollectionContext.jsx) | Loads and persists collection entries in AsyncStorage. Serializes writes, protects hydration, caches card snapshots, and separates state/action subscriptions. |
| [src/contexts/BinderContext.jsx](src/contexts/BinderContext.jsx)         | Loads and persists names and owned-entry assignments. Serializes saves and reconciles allocations after collection changes.                                    |
| [src/contexts/TradeContext.jsx](src/contexts/TradeContext.jsx)           | In-memory giving/receiving draft shared across tabs. Provides draft actions without writing collection storage; a full restart discards the draft.             |

#### Rules, API, and helpers

| File                                                           | Purpose                                                                                                                                                                 |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [src/domain/collectionRules.js](src/domain/collectionRules.js) | Pure ownership validation, saved-data parsing, variant matching, and immutable collection updates. Performs no network or storage operations.                           |
| [src/domain/binderRules.js](src/domain/binderRules.js)         | Pure binder validation, legacy-data parsing, owned-copy allocation limits, and reconciliation rules. Does not access storage or change owned quantities.                |
| [src/domain/tradeRules.js](src/domain/tradeRules.js)           | Pure trade-line updates, quantity limits, price parsing, and estimates in integer cents. Missing market prices stay distinct from zero.                                 |
| [src/hooks/useTradePrices.js](src/hooks/useTradePrices.js)     | React hook fetching prices for the distinct printing IDs in a trade. Handles cancellation, loading/error state, and retry without refetching for quantity-only changes. |
| [src/services/scryfallApi.js](src/services/scryfallApi.js)     | Scryfall HTTP boundary: card normalization, search, printing lookup, and batched prices. Centralizes request pacing, cancellation, timeouts, and readable failures.     |
| [src/styles/theme.js](src/styles/theme.js)                     | Shared color palette, page/text/form styles, and drawer styles. Keeps visual decisions consistent across screens and components.                                        |
| [src/utils/cardImageSources.js](src/utils/cardImageSources.js) | Pure image helpers choosing ordered HTTPS fallback URLs and platform-specific request headers. Fetching/rendering happens in CardArtwork.                               |

#### Tests

| File                                                               | Purpose                                                                                                                                            |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| [tests/binderRules.test.mjs](tests/binderRules.test.mjs)           | Node tests for names, saved-data compatibility, allocation limits, variants, independent removal, and reconciliation after ownership changes.      |
| [tests/collectionRules.test.mjs](tests/collectionRules.test.mjs)   | Node tests for immutable collection updates, variant metadata, valid quantities/prices/finishes, and compatibility with older saved entries.       |
| [tests/tradeRules.test.mjs](tests/tradeRules.test.mjs)             | Node tests for owned-quantity limits, independent receiving variants, inventory non-mutation, and missing/zero/finish-specific prices.             |
| [tests/cardImageSources.test.mjs](tests/cardImageSources.test.mjs) | Node tests for native/browser image headers, fallback ordering, older card snapshots, and back-face artwork selection.                             |
| [tests/scryfallApi.test.mjs](tests/scryfallApi.test.mjs)           | Node tests using mocked fetch/timers for normalization, search/printing queries, HTTP failures, price batches, cancellation, and timeout messages. |

#### Configuration, documentation, and assets

JSON does not allow comments. These files are explained here instead of adding invalid docblocks. Dependency/vendor files, generated output, Git internals, and local IDE settings are not maintained application source.

| File                                                                     | Purpose                                                                                                                                                                                       |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [package.json](package.json)                                             | Project metadata, scripts, dependencies, and the `expo-router/entry` startup entry. There is no active root `App.js` or `index.js`.                                                           |
| [package-lock.json](package-lock.json)                                   | npm's generated record of the resolved dependency tree. Keep it for reproducible installs; do not annotate or hand-edit it.                                                                   |
| [app.json](app.json)                                                     | Expo app configuration: name, slug, URL scheme, version, orientation, platform icons, and plugins. `slug` is a project identifier; `scheme` is the app-link prefix such as `cardgrimoire://`. |
| [tsconfig.json](tsconfig.json)                                           | Configures JavaScript/JSX checking and the `@/` alias. `allowJs`, `checkJs`, and `noEmit` let TypeScript check our JavaScript without converting the app to TypeScript or generating output.  |
| [eslint.config.js](eslint.config.js)                                     | Expo-based source and React Hook checks.                                                                                                                                                      |
| [.prettierrc.json](.prettierrc.json)                                     | Shared formatting settings for Prettier.                                                                                                                                                      |
| [.prettierignore](.prettierignore)                                       | Excludes generated files, dependencies, assets, IDE settings, and agent configuration from formatting.                                                                                        |
| [.gitignore](.gitignore)                                                 | Excludes dependency folders, generated build files, local environment files, and other machine-specific output from Git.                                                                      |
| [README.md](README.md)                                                   | Setup, feature scope, this code guide, validation commands, and assignment/demo notes.                                                                                                        |
| [AGENTS.md](AGENTS.md)                                                   | Repository guidance for coding assistants. It is not imported by the app or shown to users.                                                                                                   |
| [LICENSE](LICENSE)                                                       | Repository licensing terms. It is not application behavior.                                                                                                                                   |
| [assets/icon.png](assets/icon.png)                                       | Main app icon configured in `app.json`.                                                                                                                                                       |
| [assets/favicon.png](assets/favicon.png)                                 | Browser tab icon configured in `app.json`.                                                                                                                                                    |
| [assets/android-icon-foreground.png](assets/android-icon-foreground.png) | Foreground layer for the configured Android adaptive icon.                                                                                                                                    |
| [assets/android-icon-background.png](assets/android-icon-background.png) | Background layer for the configured Android adaptive icon.                                                                                                                                    |
| [assets/android-icon-monochrome.png](assets/android-icon-monochrome.png) | Monochrome layer for the configured Android adaptive icon.                                                                                                                                    |
| [assets/splash-icon.png](assets/splash-icon.png)                         | Starter splash artwork present in the repository; the current `app.json` does not explicitly reference it.                                                                                    |

`.idea/` contains local Rider settings; `node_modules/` contains installed dependencies; `.expo/` contains local Expo state; `dist/` is generated if you export there. They are not places to implement application features. A leading dot generally marks a hidden/tooling file or directory.

### How the files work together

A **component** is a function describing a piece of UI. A **screen** is a component used as a complete page; its **route** decides how you reach it. **Props** are values/callbacks passed from a parent; **state** is data React watches so it knows when to render again. A **hook** gives a component access to state, shared context, or lifecycle behavior. A **context provider** shares values across a component tree, while **AsyncStorage** keeps selected data after the app restarts. Keeping a value in context alone does not make it persistent.

1. `package.json` starts Expo Router, which loads `src/app/_layout.jsx`.
2. `AppProviders.jsx` supplies collection, binder, and trade state; `(tabs)/_layout.jsx` defines the bottom menu.
3. A small route file selects a screen. For example, `(tabs)/collection.jsx` forwards to `CollectionScreen.jsx`.
4. A screen coordinates reusable components. Search uses `CardInventoryForm.jsx` for the ownership/receiving fields and the appropriate `CardSearchDrawer` platform implementation for presentation.
5. `scryfallApi.js` fetches/normalizes remote data. Domain rules validate or transform that data without knowing about the UI.
6. A collection save goes from the form's `onSave` callback to `CollectionContext.add`, through `collectionRules.addCard`, and into AsyncStorage. The provider publishes the new state after storage succeeds, then Collection/Home/Details can render it. A receiving save goes to the in-memory Trade provider instead.

Example: adding one foil copy of Lightning Bolt is `CardSearchScreen` -> `CardInventoryForm` -> `useCollectionActions().add` -> `addCard` -> AsyncStorage -> updated collection state -> `CollectionEntry`.

### Reading the docblocks

Each maintained JS/JSX/test/config code file begins with an `@file` summary. Main components and named logic functions have docblocks immediately above their definitions. Small inline callbacks remain readable in context rather than having comments that repeat every line.

```js
/**
 * Remove an entire ownership variant without changing the original entries array.
 *
 * @param entries - Current ownership entries.
 * @param id - Ownership-entry ID to remove.
 * @returns A new array without that entry; other variants remain.
 */
```

The description states the behavior, `@param` explains an input, `@returns` explains the result, and `@throws` describes exceptions when relevant. `@type` and typed `@param` annotations can also help the editor check JavaScript; they do not validate live data. The `/** ... */` form distinguishes a docblock from an ordinary `//` implementation note.

## React Native practices applied

- `useCollection()` reads inventory state. `useCollectionActions()` supplies stable actions without subscribing to every inventory change. Collection rows use the actions hook and `memo`, so an unchanged entry can skip a parent render. Providers memoize their values. See [React context guidance](https://react.dev/reference/react/useContext#optimizing-re-renders-when-passing-objects-and-functions).
- Collection filtering and sorting use `useMemo` with a normalized query. `useDeferredValue` lets input text update before list filtering, and the collection marks deferred work as busy for accessibility. Totals are recomputed only when entries change. See [deferred rendering](https://react.dev/reference/react/useDeferredValue#deferring-re-rendering-for-a-part-of-the-ui).
- Lists retain stable entry IDs and virtualization. The collection row renderer and separator have stable identities; row heights stay dynamic for wrapping text and removal confirmations. See [React Native list guidance](https://reactnative.dev/docs/optimizing-flatlist-configuration).
- Collection and binder hydration ignore stale reads after retry/unmount, including development effect replay. A successful hydration is not repeated over active edits. Existing versioned data formats, serialized writes, and save-before-display behavior are preserved. See [effect cleanup](https://react.dev/reference/react/useEffect#fetching-data-with-effects).
- Scryfall requests retain throttling and timeout handling. Canceled queued work skips its request slot; canceling a request does not break later searches. Tests cover pre-cancellation, queued cancellation, in-flight cancellation, and timeout recovery messaging.
- Trade quantity lookup uses a memoized ID map, and USD formatting reuses one formatter. Native artwork warnings are limited to development.

These changes avoid adding a state-management or data-fetching dependency. There is no measured phone performance claim: profile a release build before tuning batch sizes or adding more memoization. The app remains plain JavaScript with its existing Expo Router screens and UI.

## Using binders

Open **Collection -> Binders**, create/open a binder, and press **Add cards**. Select a printing/condition/finish variant from your owned collection, enter the number of unassigned copies, and save. Matching variants merge within the binder. The +/− controls edit an existing allocation; **Remove from binder** frees it without removing owned cards.

Binder allocations reference collection entry IDs, keeping separate ownership variants distinct. Total assigned copies across all binders cannot exceed the number owned. If collection quantities shrink, earlier binders keep priority and later allocations are trimmed. Removing a collection entry clears its binder assignments. These changes save automatically; failed automatic saves show a retry action. Names from older mobile saves load with empty contents without changing their IDs or creation dates. Versioned binder storage remains independent of Firestore.

## Assignment mapping and demo

| Requirement                      | Demonstration                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------- |
| Useful app                       | Search Magic cards and track a personal collection.                                               |
| Three pages                      | Show Home, Collection, Add Cards search, and Card Details.                                        |
| Working list and data management | Add a card, increment/decrement quantity, filter, sort, and remove it.                            |
| Navigation menu                  | Use the bottom tabs, Collection + button, close-search button, and card-detail back button.       |
| Customized appearance            | Purple, cream, and gold theme with card artwork and reusable controls.                            |
| API or database                  | Live Scryfall requests satisfy the external API requirement; AsyncStorage adds local persistence. |

Accessibility includes control labels and roles, readable contrast, scalable text, 48-point buttons, and live feedback. VoiceOver/TalkBack must still be checked on a real device. No localization/globalization extra-credit claim is made.

Suggested demo: open Collection + → search Lightning Bolt → choose a card → choose an exact printing → set quantity, condition, finish, price and flags → save → reduce quantity in Collection → close/reopen app to show persistence → filter and remove with confirmation. Also create a binder, assign two owned copies, reload to show persistence, and remove one binder assignment while keeping the collection intact. Demonstrate an empty query and a search with no matches.

Submit the separate Analyze New Technologies paper and present on the last day of class as required. This app does not satisfy those separate submission obligations by itself.

## Validation

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npx expo export --platform web
```

The unit tests cover collection data integrity, ownership validation, older saved-data compatibility, binder allocation limits and reconciliation, printing lookup, native image headers, and image fallback ordering. Browser validation is useful but does not establish native phone behavior. Before presentation, test keyboard behavior, image loading, navigation, persistence after relaunch, offline errors, and screen reader navigation in Expo Go.

Data and images: [Scryfall](https://scryfall.com/docs/api). Magic: The Gathering belongs to Wizards of the Coast. This unofficial student app is not affiliated with either organization.
