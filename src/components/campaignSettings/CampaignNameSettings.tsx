import { useState } from "react";
import { useParams } from "react-router";

import { CAMPAIGN_NAME_MAX_LENGTH, createCampaign, updateCampaignName, validateCampaignName } from "../../api/campaigns";
import type { Campaign } from "../../datatypes/campaign";
import "./CampaignSettings.css";
import { useReadOnly } from "./ReadOnly";
import { Glyph } from "../Glyph";


export function CampaignNameSettings(
        { name, onRenamed, onCreated, locked = false }: { 
            name: string | null;
            onRenamed: (name: string) => void;
            onCreated?: (created: Campaign) => void;
            locked?: boolean
        }
    ){

    const { campaignID } = useParams();
    const creating = !campaignID
    const readOnly = useReadOnly()
    const [editing, setEditing] = useState(creating)
    const [draft, setDraft] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    function startEditing() {
        setDraft(name ?? '')
        setError(null)
        setEditing(true)
    }

    function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        if (locked) return

        const newName = validateCampaignName(draft)
        if (!newName) {
            setError(`Name must be 1–${CAMPAIGN_NAME_MAX_LENGTH} characters and cannot contain control characters.`)
            return
        }
        if (newName === name) {
            setEditing(false)
            return
        }

        setSaving(true)
        if (creating) {
            createCampaign(newName)
                .then(created => onCreated?.(created))
                .catch((err) => setError(err.response?.data?.error ?? 'Could not create campaign.'))
                .finally(() => setSaving(false))
            return
        }

        updateCampaignName(campaignID as string, newName)
            .then(() => {
                onRenamed(newName)
                setEditing(false)
            })
            .catch((err) => setError(err.response?.data?.error ?? 'Could not save name.'))
            .finally(() => setSaving(false))
    }

    return (
        <div className="campaign-name">
            <span className="setting-caption">Campaign Name</span>

            {editing ? (
                <form className="campaign-name__form" onSubmit={handleSubmit}>
                    <input
                        className="campaign-name__input"
                        aria-label="Campaign name"
                        value={draft}
                        maxLength={CAMPAIGN_NAME_MAX_LENGTH}
                        autoFocus
                        onChange={e => setDraft(e.target.value)}
                        onKeyDown={e => e.key === 'Escape' && !creating && setEditing(false)}
                    />
                    <button type="submit" className="setting-button" disabled={saving || locked}>
                        {creating ? 'Create Campaign' : 'Save'}
                    </button>
                    {!creating && (
                        <button type="button" className="setting-button setting-button--quiet" onClick={() => setEditing(false)}>
                            Cancel
                        </button>
                    )}
                </form>
            ) : (
                <div className="campaign-name__view">
                    <h2>{name ?? "Loading..."}</h2>
                    {name !== null && !readOnly && (
                        <button type="button" className="icon-button" aria-label="Edit campaign name" onClick={startEditing}>
                            <Glyph name="pen" size={14} />
                        </button>
                    )}
                </div>
            )}

            {editing && error && <p className="campaign-name__error">{error}</p>}
        </div>
    )
}
