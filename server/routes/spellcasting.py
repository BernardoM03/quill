import json

from flask import Blueprint, jsonify

from server.access import require_login
from server.db import connection
from server.helpers import error, json_body
from server.routes.characters import character_setting, editable_sheet, save_sheet
from server.rules import packs
from server.rules.spellcasting import clean_prepared, preparable_spells
from server.rules.state import (
    character_always_prepared, character_caster, sheet_spells, spell_preparation, spell_view,
)

# The sheet's Prepare Spells checklist, for classes that prepare after rests (server/rules/spellcasting.py).
# The owner, the admin and the GM may change it, as with the rest of the play state.

bp = Blueprint('spellcasting', __name__)

def _preparation_context(conn, row):
    sheet = json.loads(row['sheet'])
    build = sheet.get('build') or {}
    level = sheet.get('level', 1)
    play = sheet.setdefault('play', {})
    info = character_caster(build, level)
    if not info or info['mode'] not in ('daily', 'spellbook'):
        return None
    always = character_always_prepared(build, level)
    allowed = character_setting(conn, row, sheet).allowed
    eligible = preparable_spells(info, build.get('classChoices') or {}, play, allowed, always)
    return {'sheet': sheet, 'build': build, 'level': level, 'play': play, 'info': info, 'always': always,
            'eligible': eligible}

def _spells_payload(ctx):
    return {'spells': sheet_spells(ctx['build'], ctx['level'], ctx['play']),
            'spellPreparation': spell_preparation(ctx['build'], ctx['level'], ctx['play'])}

# What can be prepared now: {mode, limit, maxLevel, prepared, alwaysPrepared, options}.
# prepared leaves out stored spells that are no longer eligible, so saving the checklist drops them.
@bp.get('/characters/<character_id>/spell-options')
@require_login
def get_spell_options(character_id):
    with connection() as conn:
        row, failure = editable_sheet(conn, character_id)
        if failure:
            return failure
        ctx = _preparation_context(conn, row)
    if ctx is None:
        return error('This character doesn’t prepare spells.', 409)
    eligible_ids = {spell['id'] for spell in ctx['eligible']}
    spells = packs.collection('spells')
    return jsonify({
        'mode': ctx['info']['mode'],
        'limit': ctx['info']['prepared'],
        'maxLevel': ctx['info']['maxLevel'],
        'prepared': [spell_id for spell_id in ctx['play'].get('preparedSpells') or [] if spell_id in eligible_ids],
        'alwaysPrepared': sorted((spell_view(spells[spell_id]) for spell_id in ctx['always']),
                                 key=lambda view: (view['level'], view['name'])),
        'options': [spell_view(spell) for spell in ctx['eligible']],
    }), 200

# Body: {spellIds}, replacing today's prepared spells. Returns the sheet's {spells, spellPreparation}.
@bp.put('/characters/<character_id>/prepared-spells')
@require_login
def put_prepared_spells(character_id):
    body = json_body() or {}
    with connection() as conn:
        with conn:
            row, failure = editable_sheet(conn, character_id)
            if failure:
                return failure
            ctx = _preparation_context(conn, row)
            if ctx is None:
                return error('This character doesn’t prepare spells.', 409)
            spell_ids, problem = clean_prepared(body.get('spellIds'), ctx['info'],
                                                {spell['id'] for spell in ctx['eligible']})
            if problem:
                return error(problem, 400)
            if spell_ids:
                ctx['play']['preparedSpells'] = spell_ids
            else:
                ctx['play'].pop('preparedSpells', None)
            save_sheet(conn, character_id, ctx['sheet'])
    return jsonify(_spells_payload(ctx)), 200
