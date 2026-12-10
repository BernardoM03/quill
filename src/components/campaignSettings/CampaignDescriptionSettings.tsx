import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import Markdown from "react-markdown";

import { CAMPAIGN_DESCRIPTION_MAX_LENGTH } from "../../api/campaigns";
import type { campaignSettingsDescriptionAction } from "../../loaders/campaignRoute";
import "./CampaignSettings.css";
import { useReadOnly } from "./ReadOnly";
import { Glyph } from "../Glyph";
import { PageSection } from "../PageSection";

export function CampaignDescriptionSettings({ description }: { description: string | null }) {
    const fetcher = useFetcher<typeof campaignSettingsDescriptionAction>()
    const saving = fetcher.state !== 'idle'
    const error = fetcher.data && 'error' in fetcher.data ? fetcher.data.error : null
    const readOnly = useReadOnly()
    const [editing, setEditing] = useState(false)
    const [tab, setTab] = useState<'write' | 'preview'>('write')
    const [draft, setDraft] = useState('')

    // Close the editor once a save succeeds; the loader revalidates and passes the new description.
    useEffect(() => {
        if (fetcher.state === 'idle' && fetcher.data && 'ok' in fetcher.data) setEditing(false)
    }, [fetcher.state, fetcher.data])

    function startEditing() {
        setDraft(description ?? '')
        setTab('write')
        setEditing(true)
    }

    if (!editing) {
        return (
            <PageSection className="campaign-description">
                <div className="campaign-description__header">
                    <span className="setting-caption">Description</span>
                    {!readOnly && (
                        <button type="button" className="icon-button" aria-label="Edit description" onClick={startEditing}>
                            <Glyph name="pen" size={14} />
                        </button>
                    )}
                </div>
                <div className="campaign-description__body markdown">
                    {description ? <Markdown>{description}</Markdown> : <p className="muted">No description provided.</p>}
                </div>
            </PageSection>
        )
    }

    return (
        <PageSection title="Description" className="campaign-description">
            <fetcher.Form method="post" action="description" className="campaign-description__editor">
                <input type="hidden" name="description" value={draft} />
                <div className="tabs" role="tablist">
                    <button type="button" role="tab" aria-selected={tab === 'write'} onClick={() => setTab('write')}>Write</button>
                    <button type="button" role="tab" aria-selected={tab === 'preview'} onClick={() => setTab('preview')}>Preview</button>
                </div>

                {tab === 'write' ? (
                    <textarea
                        className="campaign-description__textarea"
                        aria-label="Campaign description"
                        value={draft}
                        maxLength={CAMPAIGN_DESCRIPTION_MAX_LENGTH}
                        placeholder="Markdown is supported."
                        autoFocus
                        onChange={event => setDraft(event.target.value)}
                    />
                ) : (
                    <div className="campaign-description__body markdown">
                        {draft.trim() ? <Markdown>{draft}</Markdown> : <p className="muted">Nothing to preview.</p>}
                    </div>
                )}

                <div className="campaign-description__actions">
                    {error && <p className="campaign-name__error">{error}</p>}
                    <button type="button" className="setting-button setting-button--quiet" onClick={() => setEditing(false)}>
                        Cancel
                    </button>
                    <button type="submit" className="setting-button" disabled={saving || readOnly}>Save</button>
                </div>
            </fetcher.Form>
        </PageSection>
    )
}
