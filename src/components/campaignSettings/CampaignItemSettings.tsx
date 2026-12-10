import { useCollection } from '../../packs/usePacks';
import { suspended } from '../../packs/suspended';
import { GroupedSettings } from './GroupedSettings';
import type { SaveAllowed } from './saveAllowed';

// "spellcastingFocus" -> "Spellcasting Focus"
const titleCase = (key: string) => key.replace(/([A-Z])/g, ' $1').replace(/^./, char => char.toUpperCase());

// Keys in the order they first appear, so groups follow the pack's own ordering.
const keysInOrder = (values: string[]) => [...new Set(values)];

const RARITY_ORDER = ['common', 'uncommon', 'rare', 'veryRare', 'legendary', 'artifact', 'varies'];

// Mundane equipment, grouped by category (weapons, armor, gear, ...).
export const EquipmentSettings = suspended(function EquipmentSettings({ allowed, onChange }: {
  allowed: string[] | null;
  onChange: SaveAllowed;
}) {
  const all = [...useCollection('equipment').values()].sort((first, second) => first.name.localeCompare(second.name));
  const categories = keysInOrder(all.map(item => item.category));

  return (
    <GroupedSettings
      caption="Allowed Equipment"
      noun="equipment"
      entries={all.map(item => ({ id: item.id, name: item.name, group: item.category }))}
      groups={categories.map(c => ({ key: c, label: titleCase(c) }))}
      allowed={allowed}
      onChange={onChange}
    />
  );
}, <p>Loading…</p>);

// Magic items, grouped by rarity and filterable by category (potions, rings, ...).
export const MagicItemSettings = suspended(function MagicItemSettings({ allowed, onChange }: {
  allowed: string[] | null;
  onChange: SaveAllowed;
}) {
  const all = [...useCollection('magic-items').values()].sort((first, second) => first.name.localeCompare(second.name));
  const rarities = keysInOrder(all.map(item => item.rarity))
    .sort((a, b) => RARITY_ORDER.indexOf(a) - RARITY_ORDER.indexOf(b));
  const categories = keysInOrder(all.map(item => item.category)).sort();

  return (
    <GroupedSettings
      caption="Allowed Magic Items"
      noun="magic items"
      entries={all.map(item => ({ id: item.id, name: item.name, group: item.rarity, filters: [item.category] }))}
      groups={rarities.map(r => ({ key: r, label: titleCase(r) }))}
      filters={categories.map(c => ({ key: c, label: titleCase(c) }))}
      allowed={allowed}
      onChange={onChange}
    />
  );
}, <p>Loading…</p>);
