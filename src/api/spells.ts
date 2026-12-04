import { apiClient } from "./client";
import type { SheetSpell, SpellPreparation } from "./characters";

// A spell as the Prepare Spells checklist and scroll panels show it.
export type SpellView = Omit<SheetSpell, 'prepared' | 'alwaysPrepared' | 'inSpellbook'>

// What the Prepare Spells checklist offers right now.
export interface SpellOptions {
    mode: SpellPreparation['mode'],
    limit: number,
    maxLevel: number,
    // Today's prepared spells that are still eligible.
    prepared: string[],
    // Kept prepared by features: shown ticked and locked, not counted.
    alwaysPrepared: SpellView[],
    // Ordered by level then name.
    options: SpellView[],
}

// The sheet's spell list and preparation summary after a change.
export interface SheetSpellsUpdate {
    spells: SheetSpell[],
    spellPreparation: SpellPreparation | null,
}

export function getSpellOptions(characterId: string): Promise<SpellOptions> {
    return apiClient.get(`/characters/${characterId}/spell-options`).then(response => response.data);
}

// Replaces today's prepared spells.
export function savePreparedSpells(characterId: string, spellIds: string[]): Promise<SheetSpellsUpdate> {
    return apiClient.put(`/characters/${characterId}/prepared-spells`, { spellIds }).then(response => response.data);
}

export type ScrollPurpose = 'cast' | 'learn'

// Whether the character may use the scroll this way, and why not. checkDc: an ability check needed to cast it.
export interface ScrollOption {
    allowed: boolean,
    problem: string | null,
    checkDc?: number | null,
}

export interface SpellScroll {
    id: string,
    characterId: string,
    spellId: string,
    // "Spell Scroll (Fireball)".
    name: string,
    spellName: string,
    spellLevel: number,
    school: string | null,
    description: string,
    rarity: string | null,
    // The scroll's own spell save DC and attack bonus.
    saveDc: number | null,
    attackBonus: number | null,
    // held: in the inventory; pending: waiting for the GM; used: gone.
    status: 'held' | 'pending' | 'used',
    purpose: ScrollPurpose | null,
    // How the last request ended; 'rejected' on a held scroll means the GM said no.
    decision: 'auto' | 'approved' | 'rejected' | null,
    givenAt: string,
    requestedAt: string | null,
    resolvedAt: string | null,
    // Only for the character's owner.
    options?: { cast: ScrollOption, learn: ScrollOption },
    // In the GM's campaign queue.
    characterName?: string,
    ownerName?: string,
}

export interface CharacterScrolls {
    scrolls: SpellScroll[],
    // The viewer is the campaign's GM (or the admin).
    canGive: boolean,
    // The campaign's Scroll Approval rule.
    approvalRequired: boolean,
}

export function getCharacterScrolls(characterId: string): Promise<CharacterScrolls> {
    return apiClient.get(`/characters/${characterId}/scrolls`).then(response => response.data);
}

export function giveScroll(characterId: string, spellId: string): Promise<SpellScroll> {
    return apiClient.post(`/characters/${characterId}/scrolls`, { spellId }).then(response => response.data);
}

export function takeBackScroll(scrollId: string): Promise<void> {
    return apiClient.delete(`/scrolls/${scrollId}`).then(() => undefined);
}

// spells is null while the use waits for the GM.
export function applyScroll(scrollId: string, purpose: ScrollPurpose):
    Promise<{ scroll: SpellScroll } & ({ spells: null, spellPreparation: null } | SheetSpellsUpdate)> {
    return apiClient.post(`/scrolls/${scrollId}/use`, { purpose, confirm: true }).then(response => response.data);
}

export function cancelScrollRequest(scrollId: string): Promise<SpellScroll> {
    return apiClient.delete(`/scrolls/${scrollId}/request`).then(response => response.data);
}

export function reviewScroll(scrollId: string, decision: 'approve' | 'reject'): Promise<SpellScroll> {
    return apiClient.post(`/scrolls/${scrollId}/review`, { decision }).then(response => response.data);
}

// The GM's queue: requests waiting for approval, and scrolls used without it that they haven't dismissed.
export function getCampaignScrolls(campaignId: string): Promise<{ pending: SpellScroll[], used: SpellScroll[] }> {
    return apiClient.get(`/campaigns/${campaignId}/scrolls`).then(response => response.data);
}

export function dismissScrollNotice(campaignId: string, scrollId: string): Promise<void> {
    return apiClient.post(`/campaigns/${campaignId}/scrolls/${scrollId}/dismiss`).then(() => undefined);
}
