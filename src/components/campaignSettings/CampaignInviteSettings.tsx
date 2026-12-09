import { useState } from "react";
import { useRevalidator } from "react-router";

import { createInvite, joinLink, revokeInvite, type Invite } from "../../api/invites";
import "./CampaignSettings.css";

const EXPIRY_OPTIONS = [
    { label: '1 day', value: '1' },
    { label: '7 days', value: '7' },
    { label: '30 days', value: '30' },
    { label: 'Never', value: '' },
] as const

const USES_OPTIONS = [
    { label: '1 use', value: '1' },
    { label: '5 uses', value: '5' },
    { label: '10 uses', value: '10' },
    { label: 'Unlimited', value: '' },
] as const

function inviteSummary(invite: Invite): string {
    const uses = invite.maxUses === null
        ? `${invite.useCount} used · unlimited`
        : `${Math.max(0, invite.maxUses - invite.useCount)} of ${invite.maxUses} left`
    const expiry = invite.expiresAt
        ? `Expires ${new Date(invite.expiresAt).toLocaleDateString()}`
        : 'Never expires'
    return `${uses} · ${expiry}`
}

// Active campaign invite links.
export function CampaignInviteSettings({ campaignId, invites }: { campaignId: string, invites: Invite[] | null }) {
    const { revalidate } = useRevalidator()
    const [days, setDays] = useState('7')
    const [uses, setUses] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)

    const active = invites?.filter(invite => invite.status === 'active') ?? []

    function handleCreate() {
        setBusy(true)
        setError(null)
        createInvite(campaignId, days ? Number(days) : null, uses ? Number(uses) : null)
            .then(() => revalidate())
            .catch(err => setError(err.response?.data?.error ?? 'Could not create invite.'))
            .finally(() => setBusy(false))
    }

    function handleRevoke(id: string) {
        if (!confirm('Revoke this invite? Anyone with the link will no longer be able to join.')) return
        setError(null)
        revokeInvite(id)
            .then(() => revalidate())
            .catch(err => setError(err.response?.data?.error ?? 'Could not revoke invite.'))
    }

    return (
        <div className="setting-section">
            <span className="setting-caption">Invites</span>
            <div className="invite-create">
                <select className="rules-select" aria-label="Expires after" value={days}
                    onChange={event => setDays(event.target.value)}>
                    {EXPIRY_OPTIONS.map(option => <option key={option.label} value={option.value}>Expires: {option.label}</option>)}
                </select>
                <select className="rules-select" aria-label="Number of uses" value={uses}
                    onChange={event => setUses(event.target.value)}>
                    {USES_OPTIONS.map(option => <option key={option.label} value={option.value}>{option.label}</option>)}
                </select>
                <button type="button" className="setting-button" disabled={busy} onClick={handleCreate}>
                    Create invite link
                </button>
            </div>
            {error && <p className="setting-error">{error}</p>}
            {!invites && <p className="setting-error">Could not load invites.</p>}
            {invites && active.length === 0 && <p className="muted">No active invites.</p>}
            {active.length > 0 && (
                <ul className="invite-list">
                    {active.map(invite => (
                        <li key={invite.id} className="invite">
                            <div className="invite__info">
                                <span className="invite__status">Active</span>
                                <span className="setting-hint">{inviteSummary(invite)}</span>
                            </div>
                            <div className="invite__link">
                                <input
                                    readOnly value={joinLink(invite.token)} aria-label="Invite link"
                                    onFocus={(event) => event.target.select()}
                                />
                            </div>
                            <button type="button" className="setting-button setting-button--quiet invite__revoke"
                                onClick={() => handleRevoke(invite.id)}>
                                Revoke
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
