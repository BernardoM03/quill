from server.rules import packs
from server.rules.choices import allowed_entries, resolve_choice
from server.rules.common import picked_values

# How a class's Spellcasting works at a level, read from the pack (spellcasting, progression columns).
# Three ways of getting levelled spells, each with one owner:
#   known:     picked in the wizard and changed only on levelling up (Bard, Sorcerer, Warlock).
#   daily:     prepared from the whole class list on the sheet, changing after rests (Cleric, Druid, Paladin, Ranger).
#   spellbook: the spellbook is picked in the wizard and grows from scrolls; spells are prepared from it on the sheet (Wizard).
# Cantrips are always picked in the wizard.
# Takes column(name), the class table's value at the character's level, so this module needn't import classes.py.

CANTRIPS_CHOICE = 'spellcasting-cantrips'
SPELLBOOK_CHOICE = 'spellcasting-spellbook'
KNOWN_CHOICE = 'spellcasting-spells'
SPELL_CHOICE_KIND = 'spells'

def _whole(value):
    return value if isinstance(value, int) and not isinstance(value, bool) and value > 0 else 0

# The highest spell level the class has slots for, or 0.
def max_spell_level(column):
    levels = [index + 1 for index, count in enumerate(column('spellSlots') or []) if _whole(count)]
    pact = column('pactSlots')
    if isinstance(pact, dict) and _whole(pact.get('count')):
        levels.append(_whole(pact.get('slotLevel')))
    return max(levels, default=0)

def preparation_mode(casting):
    if not casting:
        return None
    if casting.get('preparationType') == 'spellbook':
        return 'spellbook'
    return 'daily' if casting.get('swapOnLongRest') else 'known'

# {classId, className, mode, cantrips, prepared, maxLevel, spellbookSize} for a spellcasting class, else None.
# prepared is the class table's preparedSpells: how many are prepared (daily, spellbook) or known (known).
def caster(cls, level, column):
    casting = (cls or {}).get('spellcasting')
    if not casting:
        return None
    mode = preparation_mode(casting)
    book = casting.get('spellbook') or {}
    spellbook_size = _whole(book.get('startingSpells')) + _whole(book.get('spellsPerLevel')) * (level - 1)
    return {
        'classId': cls['id'], 'className': cls['name'], 'mode': mode,
        'cantrips': _whole(column('cantripsKnown')), 'prepared': _whole(column('preparedSpells')),
        'maxLevel': max_spell_level(column), 'spellbookSize': spellbook_size if mode == 'spellbook' else 0,
    }

# Whether a feature is the class's own Spellcasting feature, which gets the spell choices.
def is_spellcasting_feature(feature, cls):
    return any(effect.get('type') == 'grantSpells' and effect.get('target') == cls['id']
               for effect in feature.get('effects') or [])

# The wizard's spell choices for a spellcasting class at the context's level, resolved like pack choices.
# A campaign allowing fewer spells than the count lowers the count, so characters can still be made.
def spellcasting_choices(cls, level, context):
    info = caster(cls, level, context.column)
    if not info:
        return []
    wanted = []
    if info['cantrips']:
        wanted.append((CANTRIPS_CHOICE, info['cantrips'], [0], 'Choose your cantrips.'))
    spell_levels = list(range(1, info['maxLevel'] + 1))
    if spell_levels and info['mode'] == 'spellbook' and info['spellbookSize']:
        wanted.append((SPELLBOOK_CHOICE, info['spellbookSize'], spell_levels,
                       'Choose the spells in your spellbook. You prepare spells from it on your character sheet.'))
    elif spell_levels and info['mode'] == 'known' and info['prepared']:
        wanted.append((KNOWN_CHOICE, info['prepared'], spell_levels, 'Choose your spells.'))
    choices = []
    for choice_id, count, levels, prompt in wanted:
        raw = {'id': choice_id, 'prompt': prompt, 'from': cls['id'],
               'qualifiers': [{'type': 'spellLevel', 'spellLevels': levels}]}
        choice = resolve_choice(raw, context, count)
        if choice['options']:
            choice['count'] = min(count, len(choice['options']))
        choice['kind'] = SPELL_CHOICE_KIND
        choices.append(choice)
    return choices

def _passes_level_qualifiers(effect, level):
    return all(qualifier.get('type') != 'classLevel' or level >= qualifier.get('atLeast', 0)
               for qualifier in effect.get('qualifiers') or [])

# Spell ids the class and subclass features keep prepared (domain spells, Divine Smite), at this level.
def always_prepared_ids(cls, subclass, level, class_picks):
    spells = packs.collection('spells')
    found = set()
    for owner in (cls, subclass):
        for feature in (owner or {}).get('features') or []:
            if (feature.get('level') or 1) > level:
                continue
            for effect in feature.get('effects') or []:
                if (effect.get('type') != 'grantSpells' or not (effect.get('castingOverrides') or {}).get('alwaysPrepared')
                        or not _passes_level_qualifiers(effect, level)):
                    continue
                target = effect.get('target')
                if isinstance(target, str) and target.startswith('$choice:'):
                    targets = picked_values(class_picks.get(target[len('$choice:'):]))
                else:
                    targets = [target]
                found.update(spell_id for spell_id in targets if spell_id in spells)
    return found

def _unique(ids):
    return list(dict.fromkeys(spell_id for spell_id in ids if isinstance(spell_id, str)))

# The spells a spellbook holds: the wizard's picks, then those copied from scrolls.
def spellbook_ids(class_picks, play):
    return _unique(picked_values(class_picks.get(SPELLBOOK_CHOICE)) + list(play.get('learnedSpells') or []))

# Spells the character may prepare now, as pack entries ordered by level then name.
# daily: the class list as the campaign allows it; spellbook: the spellbook. Levels 1 to maxLevel, minus always prepared.
def preparable_spells(info, class_picks, play, allowed_content, always):
    spells = packs.collection('spells')
    if info['mode'] == 'daily':
        pool = [spell for spell in allowed_entries('spells', allowed_content)
                if info['classId'] in (spell.get('sourceIds') or [])]
    elif info['mode'] == 'spellbook':
        pool = [spells[spell_id] for spell_id in spellbook_ids(class_picks, play) if spell_id in spells]
    else:
        return []
    return sorted((spell for spell in pool if 1 <= spell.get('level', 0) <= info['maxLevel'] and spell['id'] not in always),
                  key=lambda spell: (spell.get('level', 0), spell['name']))

# Checks a new prepared list and returns (ids, None) or (None, message).
def clean_prepared(spell_ids, info, eligible_ids):
    if info is None or info['mode'] not in ('daily', 'spellbook'):
        return None, 'This character doesn’t prepare spells.'
    if not isinstance(spell_ids, list) or not all(isinstance(spell_id, str) for spell_id in spell_ids):
        return None, 'spellIds must be a list of spell ids.'
    if len(set(spell_ids)) != len(spell_ids):
        return None, 'Prepare each spell only once.'
    if len(spell_ids) > info['prepared']:
        return None, f'You can prepare at most {info["prepared"]} spells.'
    for spell_id in spell_ids:
        if spell_id not in eligible_ids:
            spell = packs.collection('spells').get(spell_id)
            name = spell['name'] if spell else spell_id
            source = 'your spellbook' if info['mode'] == 'spellbook' else f'the {info["className"]} spells you can prepare'
            return None, f'{name} isn’t one of {source}.'
    return spell_ids, None
