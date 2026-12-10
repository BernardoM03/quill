import { use } from 'react';

import { loadCollection, loadManifests } from './loader';
import type { CollectionName, Entry } from './types';

// These suspend until the data arrives, so render them inside a <Suspense> boundary (see suspended).
// A failed load throws to the nearest error boundary; the loader drops it, so the next render retries.

export function usePackManifests() {
  return use(loadManifests());
}

// All entries in a collection across installed packs, keyed by id.
export function useCollection<C extends CollectionName>(name: C): Map<string, Entry<C>> {
  return use(loadCollection(name));
}

// One entry by id, e.g. useEntry('spells', 'srd-5.2:spell/acid-arrow').
export function useEntry<C extends CollectionName>(name: C, id: string): Entry<C> | null {
  return useCollection(name).get(id) ?? null;
}
