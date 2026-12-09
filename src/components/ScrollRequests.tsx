import { useEffect, useState } from "react";
import { Link } from "react-router";

import { dismissScrollNotice, getCampaignScrolls, reviewScroll, type SpellScroll } from "../api/spells";
import "./PendingCharacters.css";

function errorMessage(err: unknown, fallback: string): string {
    return (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? fallback
}

const wants = (scroll: SpellScroll) => scroll.purpose === 'learn' ? `copy ${scroll.spellName} into their spellbook` : `cast ${scroll.spellName}`
const did = (scroll: SpellScroll) => scroll.purpose === 'learn' ? `copied ${scroll.spellName} into their spellbook` : `cast ${scroll.spellName}`

// The GM's spell scroll queue: requests waiting for approval (Scroll Approval on) and scrolls used
// without it that the GM hasn't dismissed. Renders nothing for anyone else, or while both are empty.
export default function ScrollRequests({ campaignId }: { campaignId: string }) {
    const [pending, setPending] = useState<SpellScroll[] | null>(null)
    const [used, setUsed] = useState<SpellScroll[] | null>(null)
    const [busy, setBusy] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        getCampaignScrolls(campaignId)
            .then(queue => { setPending(queue.pending); setUsed(queue.used) })
            .catch(() => { setPending(null); setUsed(null) })
    }, [campaignId])

    function review(id: string, decision: 'approve' | 'reject') {
        setBusy(id)
        setError(null)
        reviewScroll(id, decision)
            .then(() => setPending(list => list && list.filter(scroll => scroll.id !== id)))
            .catch(err => setError(errorMessage(err, 'Could not save the decision.')))
            .finally(() => setBusy(null))
    }

    function dismiss(id: string) {
        setBusy(id)
        setError(null)
        dismissScrollNotice(campaignId, id)
            .then(() => setUsed(list => list && list.filter(scroll => scroll.id !== id)))
            .catch(err => setError(errorMessage(err, 'Could not dismiss that notice.')))
            .finally(() => setBusy(null))
    }

    const hasPending = !!pending && pending.length > 0
    const hasUsed = !!used && used.length > 0
    if (!hasPending && !hasUsed) return null

    return (
        <div className="setting-section pending-characters">
            {hasPending && <>
                <span className="setting-caption">Spell Scroll Requests ({pending.length})</span>
                <ul className="change-log">
                    {pending.map(scroll => (
                        <li key={scroll.id} className="change-log__entry">
                            <div className="change-log__head">
                                <span>
                                    <Link to={`/characters/${scroll.characterId}`}>{scroll.characterName}</Link>
                                    {' '}wants to {wants(scroll)} from a {scroll.name}.
                                    <span className="muted"> · {scroll.ownerName}{scroll.requestedAt ? ` · ${new Date(scroll.requestedAt).toLocaleString()}` : ''}</span>
                                </span>
                                <span className="pending-character__actions">
                                    <button type="button" className="setting-button" disabled={busy === scroll.id}
                                        onClick={() => review(scroll.id, 'approve')}>Approve</button>
                                    <button type="button" className="setting-button setting-button--quiet" disabled={busy === scroll.id}
                                        onClick={() => review(scroll.id, 'reject')}>Reject</button>
                                </span>
                            </div>
                        </li>
                    ))}
                </ul>
                <p className="setting-hint">Approving uses up the scroll. Rejecting gives it back to the player.</p>
            </>}
            {hasUsed && <>
                <span className="setting-caption">Spell Scrolls Used</span>
                <ul className="change-log">
                    {used.map(scroll => (
                        <li key={scroll.id} className="change-log__entry">
                            <div className="change-log__head">
                                <span>
                                    <Link to={`/characters/${scroll.characterId}`}>{scroll.characterName}</Link>
                                    {' '}{did(scroll)}, using up a {scroll.name}.
                                    <span className="muted"> · {scroll.ownerName}{scroll.resolvedAt ? ` · ${new Date(scroll.resolvedAt).toLocaleString()}` : ''}</span>
                                </span>
                                <button type="button" className="setting-button setting-button--quiet" disabled={busy === scroll.id}
                                    onClick={() => dismiss(scroll.id)}>Dismiss</button>
                            </div>
                        </li>
                    ))}
                </ul>
            </>}
            {error && <p className="setting-error">{error}</p>}
        </div>
    )
}
