import { useCollection } from '../../packs/usePacks';
import { suspended } from '../../packs/suspended';
import { GroupedSettings } from './GroupedSettings';
import type { SaveAllowed } from './saveAllowed';
import { classTags } from './spellRules';

const levelName = (level: number) => (level === 0 ? 'Cantrips' : `Level ${level}`);

// Allowed spells grouped by level and tagged with their classes, with a filter for one class's list.
// The server refuses changes that leave an allowed class without cantrips.
// allowed holds the saved ids, or null for all.
function SpellSettingsBody({ allowed, onChange }: {
  allowed: string[] | null;
  onChange: SaveAllowed;
}) {
  const spells = useCollection('spells');
  const classes = useCollection('classes');

  const all = [...spells.values()].sort((first, second) => first.name.localeCompare(second.name));
  const classList = [...classes.values()];
  // Only classes with spells get tags, so Bard is "B" rather than clashing with Barbarian.
  const casters = classList.filter(classEntry => all.some(spell => spell.sourceIds?.includes(classEntry.id)));
  const tags = classTags(casters);
  const levels = [...new Set(all.map(spell => spell.level))].sort((a, b) => a - b);

  return (
    <GroupedSettings
      caption="Allowed Spells"
      noun="spells"
      entries={all.map(spell => {
        const own = casters.filter(classEntry => spell.sourceIds?.includes(classEntry.id));
        return {
          id: spell.id,
          name: spell.name,
          group: String(spell.level),
          tags: own.map(classEntry => ({ key: classEntry.id, label: tags.get(classEntry.id)!, title: classEntry.name })),
          filters: own.map(classEntry => classEntry.id),
        };
      })}
      groups={levels.map(level => ({ key: String(level), label: levelName(level) }))}
      filters={casters.map(classEntry => ({ key: classEntry.id, label: classEntry.name }))}
      allowed={allowed}
      onChange={onChange}
    />
  );
}

export const SpellSettings = suspended(SpellSettingsBody, <p>Loading…</p>);
