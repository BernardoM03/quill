import { useEffect, useState } from "react";
import { Link } from "react-router";

import {
    getPendingCharacters, getPendingSwaps, reviewCharacter, reviewSwap, type PendingCharacter, type PendingSwap,
} from "../api/characters";
import { CharacterPortrait } from "./portrait/CharacterPortrait";
import "./PendingCharacters.css";

function errorMessage(err: unknown, fallback: string): string {
    return (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? fallback
}

// The GM's queues of characters awaiting approval and of requested character swaps.
// Renders nothing for anyone else, or while both are empty.
// onSwapReviewed lets the page reload the party once a swap changes who is active.
export default function PendingCharacters({ campaignId, onSwapReviewed }: {
    campaignId: string,
    onSwapReviewed?: () => void,
}) {
    const [pending, setPending] = useState<PendingCharacter[] | null>(null)
    const [swaps, setSwaps] = useState<PendingSwap[] | null>(null)
    // The character whose reject form is open.
    const [rejecting, setRejecting] = useState<string | null>(null)
    const [reason, setReason] = useState('')
    const [busy, setBusy] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        getPendingCharacters(campaignId).then(setPending).catch(() => setPending(null))
        getPendingSwaps(campaignId).then(setSwaps).catch(() => setSwaps(null))
    }, [campaignId])

    function decideSwap(id: string, decision: 'approve' | 'reject') {
        setBusy(id)
        setError(null)
        reviewSwap(id, decision)
            .then(() => {
                setSwaps(list => list && list.filter(swap => swap.id !== id))
                onSwapReviewed?.()
            })
            .catch(err => setError(errorMessage(err, 'Could not save the decision.')))
            .finally(() => setBusy(null))
    }

    function review(id: string, decision: 'approve' | 'reject') {
        setBusy(id)
        setError(null)
        reviewCharacter(id, decision, decision === 'reject' ? reason : undefined)
            .then(() => {
                setPending(list => list && list.filter(character => character.id !== id))
                setRejecting(null)
                setReason('')
            })
            .catch(err => setError(errorMessage(err, 'Could not save the review.')))
            .finally(() => setBusy(null))
    }

    const hasPending = !!pending && pending.length > 0
    const hasSwaps = !!swaps && swaps.length > 0
    if (!hasPending && !hasSwaps) return null

    return (
        <div className="setting-section pending-characters">
            {hasSwaps && <>
                <span className="setting-caption">Waiting to Swap In ({swaps.length})</span>
                <ul className="character-list">
                    {swaps.map(swap => (
                        <li key={swap.id} className="pending-character">
                            <div className="character-row">
                                <CharacterPortrait characterId={swap.id} name={swap.name} version={swap.portraitVersion} size={40} />
                                <div className="character-row__info">
                                    <Link to={`/characters/${swap.id}`} className="character-row__name">{swap.name}</Link>
                                    <span className="character-row__campaign">
                                        {swap.ownerName}{swap.replacesName ? ` · replacing ${swap.replacesName}` : ''}
                                        {' '}· asked {new Date(swap.requestedAt).toLocaleDateString()}
                                    </span>
                                </div>
                                <div className="pending-character__actions">
                                    <button type="button" className="setting-button" disabled={busy === swap.id}
                                        onClick={() => decideSwap(swap.id, 'approve')}>
                                        Approve
                                    </button>
                                    <button type="button" className="setting-button setting-button--quiet" disabled={busy === swap.id}
                                        onClick={() => decideSwap(swap.id, 'reject')}>
                                        Reject
                                    </button>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </>}
            {hasPending && <>
                <span className="setting-caption">Waiting for Approval ({pending.length})</span>
                <ul className="character-list">
                    {pending.map(character => (
                        <li key={character.id} className="pending-character">
                            <div className="character-row">
                                <CharacterPortrait characterId={character.id} name={character.name} version={character.portraitVersion} size={40} />
                                <div className="character-row__info">
                                    <Link to={`/characters/${character.id}`} className="character-row__name">{character.name}</Link>
                                    <span className="character-row__campaign">
                                        {character.ownerName} · submitted {new Date(character.submittedAt).toLocaleDateString()}
                                    </span>
                                </div>
                                <div className="pending-character__actions">
                                    <button type="button" className="setting-button" disabled={busy === character.id}
                                        onClick={() => review(character.id, 'approve')}>
                                        Approve
                                    </button>
                                    <button type="button" className="setting-button setting-button--quiet" disabled={busy === character.id}
                                        onClick={() => { setRejecting(rejecting === character.id ? null : character.id); setReason(''); setError(null) }}>
                                        Reject…
                                    </button>
                                </div>
                            </div>
                            {rejecting === character.id && (
                                <div className="pending-character__reject">
                                    <label className="setting-hint" htmlFor={`reject-${character.id}`}>
                                        Reason (optional): shown to the player so they know what to change.
                                    </label>
                                    <textarea id={`reject-${character.id}`} rows={3} maxLength={1000} value={reason}
                                        onChange={event => setReason(event.target.value)} />
                                    <button type="button" className="setting-button setting-button--danger" disabled={busy === character.id}
                                        onClick={() => review(character.id, 'reject')}>
                                        {busy === character.id ? 'Rejecting…' : 'Reject Character'}
                                    </button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            </>}
            {error && <p className="setting-error">{error}</p>}
        </div>
    )
}
