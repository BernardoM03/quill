from server.rules import packs
from server.rules.state import character_caster, spellbook_ids

# What a character may do with a Spell Scroll the GM gave them (SRD 5.2.1 Spell Scroll):
#   cast:  read it and cast the spell. Needs the spell on the class's spell list. A spell above the
#          levels the character can cast needs an ability check of DC 10 + the spell's level.
#   learn: copy it into a spellbook. Only a class that keeps one (Wizard), for a levelled spell from its
#          list of a level it can prepare, and not already in the spellbook.
# Either use destroys the scroll.

SPELL_SCROLL_ID = 'srd-5.2:magic-item/spell-scroll'
PURPOSES = ('cast', 'learn')

# The Spell Scroll variant for a spell level as {name, rarity, saveDc, attackBonus}, read from the pack.
def scroll_variant(spell_level):
    item = packs.collection('magic-items').get(SPELL_SCROLL_ID) or {}
    slug = 'cantrip' if spell_level == 0 else f'level-{spell_level}'
    for variant in item.get('variants') or []:
        if variant.get('slug') == slug:
            overrides = next((effect.get('castingOverrides') or {} for effect in variant.get('effects') or []
                              if effect.get('type') == 'grantSpells'), {})
            return {'name': variant.get('name'), 'rarity': variant.get('rarity'),
                    'saveDc': overrides.get('saveDc'), 'attackBonus': overrides.get('attackBonus')}
    return {'name': None, 'rarity': None, 'saveDc': None, 'attackBonus': None}

def _option(problem=None, **extra):
    return {'allowed': problem is None, 'problem': problem, **extra}

# {cast: {allowed, problem, checkDc}, learn: {allowed, problem}} for this character and spell.
def scroll_options(build, level, play, spell):
    cls = packs.collection('classes').get(build.get('class') or '')
    info = character_caster(build, level)
    spell_level = spell.get('level', 0)
    on_list = bool(cls) and cls['id'] in (spell.get('sourceIds') or [])
    list_problem = None
    if not cls:
        list_problem = 'This character has no class, so it can’t read spell scrolls.'
    elif not on_list:
        list_problem = f'{spell["name"]} isn’t on the {cls["name"]} spell list.'

    max_level = info['maxLevel'] if info else 0
    check_dc = 10 + spell_level if on_list and spell_level > max_level and spell_level > 0 else None
    cast = _option(list_problem, checkDc=check_dc)

    if not info or info['mode'] != 'spellbook':
        learn_problem = 'Only a class that keeps a spellbook, such as the Wizard, can copy spells from scrolls.'
    elif list_problem:
        learn_problem = list_problem
    elif spell_level == 0:
        learn_problem = 'Cantrips can’t be copied into a spellbook.'
    elif spell_level > max_level:
        learn_problem = f'You can copy a level {spell_level} spell once you can prepare spells of that level.'
    elif spell['id'] in spellbook_ids(build.get('classChoices') or {}, play):
        learn_problem = f'{spell["name"]} is already in your spellbook.'
    else:
        learn_problem = None
    return {'cast': cast, 'learn': _option(learn_problem)}
