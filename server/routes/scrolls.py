import json
import uuid

from flask import Blueprint, g, jsonify

from server.access import require_login, require_member
from server.db import connection
from server.helpers import NOW, error, is_gm, json_body
from server.ratelimit import limit
from server.routes.characters import own_character, save_sheet, sheet_access
from server.rules import packs
from server.rules.scrolls import PURPOSES, scroll_options, scroll_variant
from server.rules.settings import with_rule_defaults
from server.rules.state import sheet_spells, spell_preparation

# Spell scrolls (character_scrolls). The campaign's GM gives them to a character; the character's player
# uses one to cast it or, for a Wizard, copy it into the spellbook (server/rules/scrolls.py).
# Under the scrollApproval rule a use waits for the GM; otherwise it happens at once and the GM is told.

bp = Blueprint('scrolls', __name__)

SCROLL_COLUMNS = 's.*, ch.name AS character_name, ch.owner_id, u.display_name AS owner_name'

def _spell(spell_id):
    return packs.collection('spells').get(spell_id) or {'id': spell_id, 'name': spell_id, 'level': 0}

def _scroll_name(spell):
    return f'Spell Scroll ({spell["name"]})'

# A scroll as the sheet and the GM's lists show it. options are what the character may do with it.
def scroll_view(row, options=None):
    spell = _spell(row['spell_id'])
    variant = scroll_variant(spell.get('level', 0))
    view = {
        'id': row['id'], 'characterId': row['character_id'], 'spellId': row['spell_id'],
        'name': _scroll_name(spell), 'spellName': spell['name'], 'spellLevel': spell.get('level', 0),
        'school': spell.get('school'), 'description': spell.get('shortDescription') or spell.get('description') or '',
        'rarity': variant['rarity'], 'saveDc': variant['saveDc'], 'attackBonus': variant['attackBonus'],
        'status': row['status'], 'purpose': row['purpose'], 'decision': row['decision'],
        'givenAt': row['given_at'], 'requestedAt': row['requested_at'], 'resolvedAt': row['resolved_at'],
    }
    if options is not None:
        view['options'] = options
    if 'character_name' in row.keys():
        view['characterName'] = row['character_name']
        view['ownerName'] = row['owner_name']
    return view

def _scroll_approval(conn, campaign_id):
    row = conn.execute('SELECT settings FROM campaigns WHERE id = ?', (campaign_id,)).fetchone()
    settings = json.loads(row['settings']) if row and row['settings'] else {}
    return with_rule_defaults(settings.get('rules'))['scrollApproval']

def _scroll_row(conn, scroll_id):
    return conn.execute(
        f'SELECT {SCROLL_COLUMNS} FROM character_scrolls s JOIN characters ch ON ch.id = s.character_id '
        'JOIN users u ON u.id = ch.owner_id WHERE s.id = ? AND ch.deleted_at IS NULL',
        (scroll_id,),
    ).fetchone()

def _sheet_parts(character_row):
    sheet = json.loads(character_row['sheet'])
    return sheet, sheet.get('build') or {}, sheet.get('level', 1), sheet.setdefault('play', {})

def _options_for(character_row, spell_id):
    _, build, level, play = _sheet_parts(character_row)
    return scroll_options(build, level, play, _spell(spell_id))

def _character_row(conn, character_id):
    return conn.execute('SELECT * FROM characters WHERE id = ? AND deleted_at IS NULL', (character_id,)).fetchone()

# Uses up the scroll, copying the spell into the spellbook for 'learn'. Returns the sheet's spells after.
# decision 'auto' leaves the GM a notice to dismiss; 'approved' means the GM already knows.
def _apply_use(conn, scroll, character_row, purpose, decision):
    sheet, build, level, play = _sheet_parts(character_row)
    if purpose == 'learn':
        learned = list(play.get('learnedSpells') or [])
        if scroll['spell_id'] not in learned:
            learned.append(scroll['spell_id'])
        play['learnedSpells'] = learned
        save_sheet(conn, character_row['id'], sheet)
    seen = '' if decision == 'auto' else f', gm_seen_at = {NOW}'
    conn.execute(
        f"UPDATE character_scrolls SET status = 'used', purpose = ?, decision = ?, resolved_at = {NOW}{seen} WHERE id = ?",
        (purpose, decision, scroll['id']),
    )
    return {'spells': sheet_spells(build, level, play), 'spellPreparation': spell_preparation(build, level, play)}

# The character's scrolls not yet used, newest first, and whether this viewer may give more.
# The owner, the admin and the GM see them; the party doesn't.
@bp.get('/characters/<character_id>/scrolls')
@require_login
def get_scrolls(character_id):
    with connection() as conn:
        row, access = sheet_access(conn, character_id)
        if row is None or access == 'party':
            return error('Character not found', 404)
        if row['campaign_id'] is None:
            return jsonify({'scrolls': [], 'canGive': False, 'approvalRequired': False}), 200
        scrolls = conn.execute(
            "SELECT * FROM character_scrolls WHERE character_id = ? AND status IN ('held', 'pending') "
            'ORDER BY given_at DESC',
            (character_id,),
        ).fetchall()
        can_give = is_gm(conn, row['campaign_id'], g.user)
        approval = _scroll_approval(conn, row['campaign_id'])
    show_options = access == 'owner'
    return jsonify({
        'scrolls': [scroll_view(scroll, _options_for(row, scroll['spell_id']) if show_options else None)
                    for scroll in scrolls],
        'canGive': can_give,
        'approvalRequired': approval,
    }), 200

# Body: {spellId}. The campaign's GM (or the admin) gives the character a Spell Scroll of any installed spell.
@bp.post('/characters/<character_id>/scrolls')
@require_login
@limit('scroll-give', 120, 60 * 60)
def give_scroll(character_id):
    spell_id = (json_body() or {}).get('spellId')
    if not isinstance(spell_id, str) or spell_id not in packs.collection('spells'):
        return error('Choose a spell from an installed pack.', 400)
    with connection() as conn:
        with conn:
            row = _character_row(conn, character_id)
            if row is None or row['campaign_id'] is None or not is_gm(conn, row['campaign_id'], g.user):
                return error('Character not found', 404)
            scroll_id = str(uuid.uuid4())
            conn.execute(
                'INSERT INTO character_scrolls (id, campaign_id, character_id, spell_id, given_by) VALUES (?, ?, ?, ?, ?)',
                (scroll_id, row['campaign_id'], character_id, spell_id, g.user['id']),
            )
            scroll = conn.execute('SELECT * FROM character_scrolls WHERE id = ?', (scroll_id,)).fetchone()
    return jsonify(scroll_view(scroll)), 201

# The GM takes back a scroll that hasn't been used, such as one given by mistake.
@bp.delete('/scrolls/<scroll_id>')
@require_login
def take_back_scroll(scroll_id):
    with connection() as conn:
        with conn:
            scroll = _scroll_row(conn, scroll_id)
            if scroll is None or not is_gm(conn, scroll['campaign_id'], g.user):
                return error('Scroll not found', 404)
            if scroll['status'] == 'used':
                return error('That scroll has already been used.', 409)
            conn.execute('DELETE FROM character_scrolls WHERE id = ?', (scroll_id,))
    return jsonify({'success': True}), 200

# Body: {purpose: 'cast' | 'learn', confirm: true}. The character's owner (or the admin) uses a held scroll.
# Returns {scroll, spells, spellPreparation}; spells is null while the use waits for the GM.
@bp.post('/scrolls/<scroll_id>/use')
@require_login
def use_scroll(scroll_id):
    body = json_body() or {}
    purpose = body.get('purpose')
    if purpose not in PURPOSES:
        return error('purpose must be "cast" or "learn".', 400)
    if body.get('confirm') is not True:
        return error('Confirm that the scroll will be used up.', 400)
    with connection() as conn:
        with conn:
            scroll = _scroll_row(conn, scroll_id)
            character = own_character(conn, scroll['character_id']) if scroll else None
            if character is None:
                return error('Scroll not found', 404)
            if scroll['status'] != 'held':
                return error('That scroll is already waiting for the GM or has been used.', 409)
            option = _options_for(character, scroll['spell_id'])[purpose]
            if not option['allowed']:
                return error(option['problem'], 409)
            spells = None
            if _scroll_approval(conn, scroll['campaign_id']):
                conn.execute(
                    f"UPDATE character_scrolls SET status = 'pending', purpose = ?, decision = NULL, requested_at = {NOW} "
                    'WHERE id = ?',
                    (purpose, scroll_id),
                )
            else:
                spells = _apply_use(conn, scroll, character, purpose, 'auto')
            updated = conn.execute('SELECT * FROM character_scrolls WHERE id = ?', (scroll_id,)).fetchone()
    return jsonify({'scroll': scroll_view(updated), **(spells or {'spells': None, 'spellPreparation': None})}), 200

# The owner withdraws a request still waiting for the GM; the scroll goes back to held.
@bp.delete('/scrolls/<scroll_id>/request')
@require_login
def cancel_scroll_request(scroll_id):
    with connection() as conn:
        with conn:
            scroll = _scroll_row(conn, scroll_id)
            if scroll is None or own_character(conn, scroll['character_id']) is None:
                return error('Scroll not found', 404)
            if scroll['status'] != 'pending':
                return error('That scroll isn’t waiting for the GM.', 409)
            conn.execute("UPDATE character_scrolls SET status = 'held', purpose = NULL, requested_at = NULL WHERE id = ?",
                         (scroll_id,))
            updated = conn.execute('SELECT * FROM character_scrolls WHERE id = ?', (scroll_id,)).fetchone()
    return jsonify(scroll_view(updated)), 200

# Body: {decision: 'approve' | 'reject'}. Approving uses the scroll as asked, if the character still may;
# rejecting returns it to the character's inventory.
@bp.post('/scrolls/<scroll_id>/review')
@require_login
def review_scroll(scroll_id):
    decision = (json_body() or {}).get('decision')
    if decision not in ('approve', 'reject'):
        return error('decision must be "approve" or "reject".', 400)
    with connection() as conn:
        with conn:
            scroll = _scroll_row(conn, scroll_id)
            if scroll is None or not is_gm(conn, scroll['campaign_id'], g.user):
                return error('Scroll not found', 404)
            if scroll['status'] != 'pending':
                return error('That scroll isn’t waiting for review.', 409)
            if decision == 'reject':
                conn.execute(
                    f"UPDATE character_scrolls SET status = 'held', purpose = NULL, requested_at = NULL, "
                    f"decision = 'rejected', resolved_at = {NOW} WHERE id = ?",
                    (scroll_id,),
                )
            else:
                character = _character_row(conn, scroll['character_id'])
                option = _options_for(character, scroll['spell_id'])[scroll['purpose']]
                if not option['allowed']:
                    return error(f'The character can’t do that anymore: {option["problem"]} Reject the request instead.', 409)
                _apply_use(conn, scroll, character, scroll['purpose'], 'approved')
            updated = _scroll_row(conn, scroll_id)
    return jsonify(scroll_view(updated)), 200

# The GM's scroll queue: {pending: requests waiting for approval, oldest first;
# used: scrolls used without approval that the GM hasn't dismissed, newest first}.
@bp.get('/campaigns/<campaign_id>/scrolls')
@require_member
def campaign_scrolls(campaign_id):
    with connection() as conn:
        if not is_gm(conn, campaign_id, g.user):
            return error('Not found', 404)
        base = (f'SELECT {SCROLL_COLUMNS} FROM character_scrolls s JOIN characters ch ON ch.id = s.character_id '
                'JOIN users u ON u.id = ch.owner_id WHERE s.campaign_id = ? AND ch.deleted_at IS NULL AND ')
        pending = conn.execute(base + "s.status = 'pending' ORDER BY s.requested_at", (campaign_id,)).fetchall()
        used = conn.execute(base + "s.status = 'used' AND s.gm_seen_at IS NULL ORDER BY s.resolved_at DESC LIMIT 100",
                            (campaign_id,)).fetchall()
    return jsonify({'pending': [scroll_view(row) for row in pending], 'used': [scroll_view(row) for row in used]}), 200

# Hides a used-scroll notice from the GM's queue.
@bp.post('/campaigns/<campaign_id>/scrolls/<scroll_id>/dismiss')
@require_member
def dismiss_scroll(campaign_id, scroll_id):
    with connection() as conn:
        with conn:
            if not is_gm(conn, campaign_id, g.user):
                return error('Not found', 404)
            updated_count = conn.execute(
                f"UPDATE character_scrolls SET gm_seen_at = {NOW} WHERE id = ? AND campaign_id = ? AND status = 'used' "
                'AND gm_seen_at IS NULL',
                (scroll_id, campaign_id),
            ).rowcount
    if not updated_count:
        return error('Notice not found', 404)
    return jsonify({'success': True}), 200
