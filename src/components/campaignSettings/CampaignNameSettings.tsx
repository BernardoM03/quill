import { useEffect, useState } from "react";
import { useFetcher } from "react-router";

import { CAMPAIGN_NAME_MAX_LENGTH } from "../../api/campaigns";
import type { campaignSettingsAction } from "../../loaders/campaignRoute";
import "./CampaignSettings.css";
import { useReadOnly } from "./ReadOnly";
import { Glyph } from "../Glyph";


// Shows the campaign name with a pen that opens a rename form, posted to the settings route's action.
export function CampaignNameSettings(
    { name, locked = false }: {
        name: string;
        locked?: boolean
    }
) {

    const fetcher = useFetcher<typeof campaignSettingsAction>()
    const saving = fetcher.state !== 'idle'
    const error = fetcher.data && 'error' in fetcher.data ? fetcher.data.error : null
    const [editing, setEditing] = useState(false)
    const readOnly = useReadOnly()

    // Close the form once a rename succeeds; the loader revalidates and passes the new name.
    useEffect(() => {
        if (fetcher.state === 'idle' && fetcher.data && 'ok' in fetcher.data) setEditing(false)
    }, [fetcher.state, fetcher.data])

    return (
        <div className="campaign-name">
            <span className="setting-caption">Campaign Name</span>
            {editing ?
                <div>
                    <fetcher.Form method="post" className="campaign-name__form">
                        <input
                            name="name"
                            className="campaign-name__input"
                            aria-label="Campaign name"
                            defaultValue={name}
                            maxLength={CAMPAIGN_NAME_MAX_LENGTH}
                            required
                            autoFocus
                            onKeyDown={e => e.key === 'Escape' && setEditing(false)}
                        />
                        <button type="submit" className="setting-button" disabled={saving || locked}>Save</button>
                        <button type="button" className="setting-button setting-button--quiet" onClick={() => setEditing(false)}>
                            Cancel
                        </button>
                    </fetcher.Form>
                    {error && <p className="campaign-name__error">{error}</p>}
                </div>
                :
                <div className="campaign-name__view">
                    <h2>{name}</h2>
                    {!readOnly && (
                        <button type="button" className="icon-button" aria-label="Edit campaign name" onClick={() => setEditing(true)}>
                            <Glyph name="pen" size={14} />
                        </button>
                    )}
                </div>
            }
        </div>
    )
}
