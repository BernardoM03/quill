import os
import sqlite3
from contextlib import contextmanager

# Kept outside public/ so Vite never serves it.
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
DB_PATH = os.path.join(DATA_DIR, 'quill.db')

NOW_SQL = "(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))"

# Entry n upgrades the database to schema version n. Entry 1 is the whole baseline schema
# (the pre-release migrations 1-16 squashed into one). Append new migrations and never edit
# one that has shipped. Migrations run with foreign keys off so a table can be rebuilt
# (create <table>_new, copy, drop, rename) without DROP TABLE cascading into child tables;
# init_db runs PRAGMA foreign_key_check before committing.
MIGRATIONS = [
    # 1: baseline schema
    f'''
    -- Accounts ------------------------------------------------------------------------

    CREATE TABLE users (
        id            TEXT PRIMARY KEY,                 -- UUID
        username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
        display_name  TEXT NOT NULL,
        password_hash TEXT,                             -- NULL until set
        is_admin      INTEGER NOT NULL DEFAULT 0 CHECK (is_admin IN (0, 1)),
        created_at    TEXT NOT NULL DEFAULT {NOW_SQL},
        deleted_at    TEXT                              -- soft delete; admin may restore within 30 days
    );

    -- Snapshots of deleted accounts, kept 30 days so the admin can restore them.
    CREATE TABLE deleted_accounts (
        id         TEXT PRIMARY KEY,                    -- the deleted user's id
        username   TEXT NOT NULL,
        snapshot   TEXT NOT NULL CHECK (json_valid(snapshot)),  -- user, memberships, characters
        deleted_at TEXT NOT NULL DEFAULT {NOW_SQL}
    );

    -- Campaigns -----------------------------------------------------------------------

    CREATE TABLE campaigns (
        id          TEXT PRIMARY KEY,                   -- UUID
        owner_id    TEXT NOT NULL REFERENCES users(id),
        name        TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        settings    TEXT NOT NULL DEFAULT '{{}}' CHECK (json_valid(settings)),  -- rules and questions (schemas/records/campaign-settings.schema.json)
        created_at  TEXT NOT NULL DEFAULT {NOW_SQL},
        updated_at  TEXT NOT NULL DEFAULT {NOW_SQL}
    );
    CREATE INDEX campaigns_owner ON campaigns(owner_id);

    CREATE TABLE memberships (
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role        TEXT NOT NULL CHECK (role IN ('gm', 'player')),
        joined_at   TEXT NOT NULL DEFAULT {NOW_SQL},
        PRIMARY KEY (campaign_id, user_id)
    );
    CREATE INDEX memberships_user ON memberships(user_id);

    CREATE TABLE invites (
        id          TEXT PRIMARY KEY,                   -- UUID
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        created_by  TEXT NOT NULL REFERENCES users(id),
        token_hash  TEXT NOT NULL UNIQUE,               -- SHA-256 of the link token; raw token is never stored
        max_uses    INTEGER CHECK (max_uses IS NULL OR max_uses > 0),  -- NULL = unlimited
        use_count   INTEGER NOT NULL DEFAULT 0,
        expires_at  TEXT,                               -- NULL = never
        revoked_at  TEXT,
        created_at  TEXT NOT NULL DEFAULT {NOW_SQL}
    );
    CREATE INDEX invites_campaign ON invites(campaign_id);

    -- Allowed content. A collection with a row in campaign_content_limits is limited to its
    -- rows in campaign_content; a collection without one allows everything in it.
    CREATE TABLE campaign_content_limits (
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        collection  TEXT NOT NULL,                      -- a pack collection: species, spells, ...
        PRIMARY KEY (campaign_id, collection)
    ) WITHOUT ROWID;

    CREATE TABLE campaign_content (
        campaign_id TEXT NOT NULL,
        collection  TEXT NOT NULL,
        entry_id    TEXT NOT NULL,                      -- a pack id: srd-5.2:spell/fireball
        PRIMARY KEY (campaign_id, collection, entry_id),
        FOREIGN KEY (campaign_id, collection) REFERENCES campaign_content_limits(campaign_id, collection) ON DELETE CASCADE
    ) WITHOUT ROWID;

    -- Characters ----------------------------------------------------------------------

    -- A campaign character hangs off its owner's membership, so leaving or being removed from
    -- the campaign deletes it. campaign_id NULL: the Character Sandbox; SQLite skips a
    -- composite foreign key with a NULL column, so sandbox characters belong to the owner alone.
    -- status: draft (saved, not submitted), pending (waiting for the GM; characterApproval on),
    -- approved (playable), rejected (sent back with review_reason). Only approved can be active.
    CREATE TABLE characters (
        id                TEXT PRIMARY KEY,             -- UUID
        campaign_id       TEXT REFERENCES campaigns(id) ON DELETE CASCADE,
        owner_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name              TEXT NOT NULL,
        sheet             TEXT NOT NULL DEFAULT '{{}}' CHECK (json_valid(sheet)),  -- schemas/records/sheet.schema.json
        personal_notes    TEXT NOT NULL DEFAULT '',     -- owner and admin only; kept out of sheet
        status            TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('draft', 'pending', 'approved', 'rejected')),
        review_reason     TEXT,
        is_active         INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0, 1)),
        -- What the party sees with partyVisibility 'misleading': {{name, species, className}},
        -- each a string or missing (the real one shows). NULL: no disguise.
        disguise          TEXT CHECK (disguise IS NULL OR json_valid(disguise)),
        -- A request to make this the active character (characterSwapApproval on). At most one per
        -- player per campaign; approving activates it, rejecting or cancelling clears it.
        swap_requested_at TEXT,
        created_at        TEXT NOT NULL DEFAULT {NOW_SQL},
        updated_at        TEXT NOT NULL DEFAULT {NOW_SQL},
        deleted_at        TEXT,
        FOREIGN KEY (campaign_id, owner_id) REFERENCES memberships(campaign_id, user_id) ON DELETE CASCADE,
        CHECK (campaign_id IS NOT NULL OR is_active = 0)
    );
    CREATE INDEX characters_campaign ON characters(campaign_id, owner_id);
    CREATE INDEX characters_owner ON characters(owner_id);
    -- At most one active character per player per campaign.
    CREATE UNIQUE INDEX characters_one_active
        ON characters(campaign_id, owner_id) WHERE is_active = 1 AND deleted_at IS NULL;
    CREATE INDEX characters_pending ON characters(campaign_id) WHERE status = 'pending';
    CREATE INDEX characters_swap_requests ON characters(campaign_id) WHERE swap_requested_at IS NOT NULL;

    -- Kept apart so characters rows stay small.
    CREATE TABLE character_portraits (
        character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
        image        BLOB NOT NULL,                     -- 256x256 WebP, re-encoded by the server
        updated_at   TEXT NOT NULL DEFAULT {NOW_SQL}
    );

    -- The creation wizard in progress (schemas/records/draft.schema.json). Hangs off the
    -- membership like a character; campaign_id NULL is the sandbox. rolls: ability score rolls
    -- made by the server, so a player can't reroll until they like the result.
    CREATE TABLE character_drafts (
        id          TEXT PRIMARY KEY,                   -- UUID
        owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        campaign_id TEXT REFERENCES campaigns(id) ON DELETE CASCADE,
        draft       TEXT NOT NULL DEFAULT '{{}}' CHECK (json_valid(draft)),
        step        TEXT,                               -- the wizard step to reopen on
        rolls       TEXT CHECK (rolls IS NULL OR json_valid(rolls)),
        created_at  TEXT NOT NULL DEFAULT {NOW_SQL},
        updated_at  TEXT NOT NULL DEFAULT {NOW_SQL},
        FOREIGN KEY (campaign_id, owner_id) REFERENCES memberships(campaign_id, user_id) ON DELETE CASCADE
    );
    CREATE INDEX character_drafts_owner ON character_drafts(owner_id, updated_at);
    CREATE INDEX character_drafts_campaign ON character_drafts(campaign_id, owner_id);

    -- Changes to an approved character's picks, logged for the GM when characterApproval is on.
    -- changes: [{{field, from, to}}]. First-time picks (a choice gained on levelling up) aren't logged.
    CREATE TABLE character_changes (
        id           TEXT PRIMARY KEY,                  -- UUID
        campaign_id  TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
        changes      TEXT NOT NULL CHECK (json_valid(changes)),
        created_at   TEXT NOT NULL DEFAULT {NOW_SQL},
        dismissed_at TEXT                               -- the GM has seen it
    );
    CREATE INDEX character_changes_campaign ON character_changes(campaign_id, created_at);
    CREATE INDEX character_changes_character ON character_changes(character_id);

    -- Spell scrolls the GM gives a campaign character. held: in the inventory. pending: the
    -- player asked to use it (cast or learn) and scrollApproval makes it wait for the GM.
    -- used: cast, or copied into the spellbook (play.learnedSpells). decision: how the last
    -- request ended (rejected returns it to held). gm_seen_at: set at once if the GM approved.
    CREATE TABLE character_scrolls (
        id           TEXT PRIMARY KEY,                  -- UUID
        campaign_id  TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
        spell_id     TEXT NOT NULL,                     -- pack spell id
        status       TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'pending', 'used')),
        purpose      TEXT CHECK (purpose IS NULL OR purpose IN ('cast', 'learn')),
        decision     TEXT CHECK (decision IS NULL OR decision IN ('auto', 'approved', 'rejected')),
        given_by     TEXT REFERENCES users(id) ON DELETE SET NULL,
        given_at     TEXT NOT NULL DEFAULT {NOW_SQL},
        requested_at TEXT,
        resolved_at  TEXT,
        gm_seen_at   TEXT
    );
    CREATE INDEX character_scrolls_character ON character_scrolls(character_id, status);
    CREATE INDEX character_scrolls_campaign ON character_scrolls(campaign_id, status);

    -- Maps ----------------------------------------------------------------------------

    -- A map is a draft while the GM sets its scale, then ready, which locks the grid.
    -- land: the hexes that make up the map, as [[col, row], ...].
    CREATE TABLE campaign_maps (
        id           TEXT PRIMARY KEY,                  -- UUID
        campaign_id  TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        name         TEXT NOT NULL,
        kind         TEXT NOT NULL CHECK (kind IN ('hex', 'battle', 'world')),
        visibility   TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),  -- private: GM only
        status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready')),
        unit         TEXT NOT NULL CHECK (unit IN ('mi', 'km')),
        hex_size     INTEGER NOT NULL CHECK (hex_size > 0),    -- centre to centre, in unit
        map_width    INTEGER NOT NULL CHECK (map_width > 0),   -- what the image's width covers, in unit
        show_outline INTEGER NOT NULL DEFAULT 1 CHECK (show_outline IN (0, 1)),  -- players see hidden hexes as blanks
        image_width  INTEGER NOT NULL,                  -- of the stored image, in pixels
        image_height INTEGER NOT NULL,
        land         TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(land)),
        created_at   TEXT NOT NULL DEFAULT {NOW_SQL},
        updated_at   TEXT NOT NULL DEFAULT {NOW_SQL}
    );
    CREATE INDEX campaign_maps_campaign ON campaign_maps(campaign_id, created_at);

    -- Kept apart so map rows stay small.
    CREATE TABLE campaign_map_images (
        map_id TEXT PRIMARY KEY REFERENCES campaign_maps(id) ON DELETE CASCADE,
        image  BLOB NOT NULL,                           -- WebP, re-encoded by the server; GM only
        mask   BLOB NOT NULL                            -- 1-bit PNG: the image's land (server/maps.py)
    );

    -- A hex has a row only once the GM changes it.
    CREATE TABLE campaign_map_hexes (
        map_id     TEXT NOT NULL REFERENCES campaign_maps(id) ON DELETE CASCADE,
        hex_col    INTEGER NOT NULL,
        hex_row    INTEGER NOT NULL,
        data       TEXT NOT NULL CHECK (json_valid(data)),  -- schemas/records/hex.schema.json
        updated_at TEXT NOT NULL DEFAULT {NOW_SQL},
        PRIMARY KEY (map_id, hex_col, hex_row)
    ) WITHOUT ROWID;
    ''',
    # 2: one draft per account; keep each player's most recently edited draft
    '''
    DELETE FROM character_drafts WHERE id NOT IN (
        SELECT id FROM (
            SELECT id, ROW_NUMBER() OVER (PARTITION BY owner_id ORDER BY updated_at DESC, id) AS n
            FROM character_drafts
        ) WHERE n = 1
    );
    DROP INDEX character_drafts_owner;
    CREATE UNIQUE INDEX character_drafts_one_per_owner ON character_drafts(owner_id);
    ''',
    # 3: store raw invite tokens so active invite links stay copyable
    f'''
    DROP TABLE invites;
    CREATE TABLE invites (
        id          TEXT PRIMARY KEY,                   -- UUID
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        created_by  TEXT NOT NULL REFERENCES users(id),
        token       TEXT NOT NULL UNIQUE,               -- URL-safe invite token
        max_uses    INTEGER CHECK (max_uses IS NULL OR max_uses > 0),  -- NULL = unlimited
        use_count   INTEGER NOT NULL DEFAULT 0,
        expires_at  TEXT,                               -- NULL = never
        revoked_at  TEXT,
        created_at  TEXT NOT NULL DEFAULT {NOW_SQL}
    );
    CREATE INDEX invites_campaign ON invites(campaign_id);
    ''',
]
SCHEMA_VERSION = len(MIGRATIONS)

def connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON')
    return conn

# Opens a connection that is closed on exit; use `with conn:` inside it for a transaction.
@contextmanager
def connection():
    conn = connect()
    try:
        yield conn
    finally:
        conn.close()

# Runs one migration in its own transaction. Foreign keys are off (the pragma is ignored
# inside a transaction, so it is set first) and checked before the commit.
def _migrate(conn, version):
    conn.execute('PRAGMA foreign_keys = OFF')
    try:
        # executescript commits any open transaction first, then leaves this one open.
        conn.executescript('BEGIN;' + MIGRATIONS[version - 1])
        broken = conn.execute('PRAGMA foreign_key_check').fetchall()
        if broken:
            raise RuntimeError(f'Migration {version} broke {len(broken)} foreign key(s), first in {broken[0][0]}')
        conn.execute("UPDATE meta SET value = ? WHERE key = 'schema_version'", (str(version),))
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.execute('PRAGMA foreign_keys = ON')

# Creates the database on first run and applies pending migrations; safe on every startup.
def init_db():
    os.makedirs(DATA_DIR, exist_ok=True)
    with connection() as conn:
        conn.execute('PRAGMA journal_mode = WAL')
        conn.execute('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
        conn.execute("INSERT OR IGNORE INTO meta (key, value) VALUES ('schema_version', '0')")
        conn.commit()
        current_version = int(conn.execute("SELECT value FROM meta WHERE key = 'schema_version'").fetchone()['value'])
        if current_version > SCHEMA_VERSION:
            raise RuntimeError(
                f'{os.path.realpath(DB_PATH)} is at schema v{current_version}, newer than this code (v{SCHEMA_VERSION}). '
                'Pre-release databases from before the schema was squashed must be deleted and recreated.')
        for version in range(current_version + 1, SCHEMA_VERSION + 1):
            _migrate(conn, version)

if __name__ == '__main__':
    init_db()
    print(f'Database ready at {os.path.realpath(DB_PATH)} (schema v{SCHEMA_VERSION})')
