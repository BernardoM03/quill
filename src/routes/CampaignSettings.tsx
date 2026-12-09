import { Link, useBeforeUnload, useBlocker, useLoaderData, useNavigate, useParams, useRevalidator } from "react-router";
import { useState, useEffect, useRef } from 'react'

import type { CampaignDetails } from "../datatypes/campaignDetails";
import { updateCampaignAllowed, updateCampaignRules } from "../api/campaigns";
import type { CampaignRules } from "../datatypes/campaignRules";

import { CollectionSettings } from "../components/campaignSettings/CampaignCollectionSettings";
import { ClassSettings } from "../components/campaignSettings/CampaignClassSettings";
import { SpellSettings } from "../components/campaignSettings/CampaignSpellSettings";
import { EquipmentSettings, MagicItemSettings } from "../components/campaignSettings/CampaignItemSettings";
import { AdvancedRulesSettings, RulesSettings } from "../components/campaignSettings/CampaignRulesSettings";
import BackButton from "../components/BackButton";
import DeleteCampaignDialog from "../components/DeleteCampaignDialog";
import { CampaignNameSettings } from "../components/campaignSettings/CampaignNameSettings";
import { CampaignDescriptionSettings } from "../components/campaignSettings/CampaignDescriptionSettings";
import { CampaignInviteSettings } from "../components/campaignSettings/CampaignInviteSettings";
import { CampaignMemberSettings } from "../components/campaignSettings/CampaignMemberSettings";
import { ReadOnlyContext } from "../components/campaignSettings/ReadOnly";
import { CampaignQuestionsSettings } from "../components/campaignSettings/CampaignQuestionsSettings";
import type { campaignSettingsLoader } from "../loaders/campaignRoute";

const proficiencies = [
    { collection: 'skills', caption: 'Allowed Skills' },
    { collection: 'tools', caption: 'Allowed Tools' },
    { collection: 'languages', caption: 'Allowed Languages' },
] as const

const SETTINGS_TABS = [
    { id: 'general', label: 'General' },
    { id: 'rules', label: 'Rules' },
    { id: 'content', label: 'Content' },
] as const

export default function CampaignSettings() {
    const { campaignID } = useParams() as { campaignID: string };
    const navigate = useNavigate();
    const loaded = useLoaderData<typeof campaignSettingsLoader>()

    const [ tab, setTab ] = useState('general')
    const content = tab === 'content'
    const general = tab === 'general'
    const rules = tab === 'rules'

    // A local copy so section changes can apply optimistically; replaced whenever the loader revalidates.
    const [campaignDetails, setCampaignDetails] = useState<CampaignDetails | null>(loaded?.campaign ?? null)
    useEffect(() => setCampaignDetails(loaded?.campaign ?? null), [loaded])
    const patch = (changes: Partial<CampaignDetails>) => setCampaignDetails(details => details && { ...details, ...changes })
    // A failed save reloads the campaign, which undoes the optimistic change.
    const { revalidate } = useRevalidator()
    const [deleteConfirmation, setDeleteConfirmation] = useState(false)
    // Set on delete, so leaving isn't blocked even if the settings were broken.
    const deleted = useRef(false)
    // Numbers allowed-content saves so only the newest one's problems are shown.
    const latestAllowedSave = useRef(0)

    const playerView = campaignDetails?.role === 'player'
    const problems = campaignDetails?.problems ?? []
    const lockEdit = problems.length > 0 && !playerView

    const blocker = useBlocker(({ currentLocation, nextLocation }) =>
        lockEdit && !deleted.current && currentLocation.pathname !== nextLocation.pathname)
    useEffect(() => {
        if (blocker.state === 'blocked') blocker.reset()
    }, [blocker])

    useBeforeUnload(event => { if (lockEdit) event.preventDefault() })

    // Applies the change optimistically; a failed save reloads the campaign.
    // Related collections (a class and its subclasses) are saved together so the server checks them as one change.
    // Rejects with the server's reason, which the section shows beside the toggle.
    function handleAllowedChanges(changes: Record<string, string[] | null>): Promise<void> {
        setCampaignDetails(details => details && { ...details, allowedContent: { ...details.allowedContent, ...changes } })
        const request = ++latestAllowedSave.current
        return updateCampaignAllowed(campaignID, changes)
            .then(problems => {
                // Saves can overlap, and only the last one sent knows the final state.
                if (request === latestAllowedSave.current) patch({ problems })
            })
            .catch(err => {
                revalidate()
                // The server refuses changes such as leaving a class with no subclasses or cantrips.
                throw new Error(err.response?.data?.error ?? 'Could not save.')
            })
    }

    function handleAllowedChange(collection: string, ids: string[] | null): Promise<void> {
        return handleAllowedChanges({ [collection]: ids })
    }

    // Applies the rules optimistically; a failed save reloads the campaign.
    function handleRulesChange(changed: Partial<CampaignRules>) {
        setCampaignDetails(details => details && { ...details, rules: { ...details.rules, ...changed } })
        updateCampaignRules(campaignID, changed).catch(() => revalidate())
    }

    function handleDeleted() {
        deleted.current = true
        navigate('/', { replace: true })
    }

    // The loader gives null when the campaign is gone or the user isn't a member.
    if (!campaignDetails) {
        return (
            <div className="page">
                <BackButton/>
                <h1>Campaign not found</h1>
                <p className="muted">It may have been deleted, or you aren’t a member.</p>
                <Link to="/" className="setting-button">Go home</Link>
            </div>
        )
    }

    return (
        <ReadOnlyContext.Provider value={playerView}>

        <div className="page">
            <BackButton disabled={lockEdit}/>
            <h1>{playerView ? 'Campaign Information' : 'Campaign Settings'}</h1>
            {lockEdit && (
                <div className="settings-problems" role="alert">
                    <strong>Fix these settings before leaving this page:</strong>
                    <ul>{problems.map(problem => <li key={problem}>{problem}</li>)}</ul>
                    {!content && (
                        <button type="button" className="setting-button" onClick={() => setTab('content')}>Go to Content</button>
                    )}
                </div>
            )}

            <div className="tabs settings-tabs" role="tablist">
                {SETTINGS_TABS.map(settingTab => (
                    <button key={settingTab.id} type="button" role="tab" onClick={() => setTab(settingTab.id)} aria-selected={tab === settingTab.id}>
                        {settingTab.label}
                    </button>
                ))}
            </div>

            {/* GENERAL SETTINGS TAB */}
            {general && (
                <div>
                    <ReadOnlyContext.Provider value={playerView || lockEdit}>
                        <div>
                            <CampaignNameSettings name={campaignDetails.name}/>
                            <CampaignDescriptionSettings description={campaignDetails.description}/>
                            <CampaignMemberSettings campaignId={campaignID} members={loaded?.members ?? null}/>
                        </div>
                    </ReadOnlyContext.Provider>
                    { !playerView && (
                        <div>
                            <CampaignInviteSettings campaignId={campaignID} invites={loaded?.invites ?? null}/>
                            <div className="settings-danger">
                                <button type="button" className="setting-button setting-button--danger" onClick={() => setDeleteConfirmation(true)}>
                                    Delete Campaign
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
            {deleteConfirmation && (
                <DeleteCampaignDialog
                    id={campaignID} name={campaignDetails.name}
                    onClose={() => setDeleteConfirmation(false)}
                    onDeleted={handleDeleted}
                />
            )}
            {/* RULES SETTINGS TAB */}
            {rules && (
                <div>
                    <RulesSettings rules={campaignDetails.rules} limits={campaignDetails.ruleLimits} onChange={handleRulesChange}/>
                    <AdvancedRulesSettings rules={campaignDetails.rules} onChange={handleRulesChange}/>
                    <CampaignQuestionsSettings questions={campaignDetails.questions} onSaved={questions => patch({ questions })}/>
                </div>
            )}
            {/* CONTENT SETTINGS TAB */}
            {content && (
                <div>
                    <CollectionSettings
                        collection="species" caption="Allowed Species" noun="species" requireOne
                        allowed={campaignDetails.allowedContent.species ?? null}
                        onChange={ids => handleAllowedChange('species', ids)}
                    />
                    <CollectionSettings
                        collection="origins" caption="Allowed Backgrounds" noun="backgrounds" requireOne
                        allowed={campaignDetails.allowedContent.origins ?? null}
                        onChange={ids => handleAllowedChange('origins', ids)}
                    />
                    <ClassSettings
                        allowedClasses={campaignDetails.allowedContent.classes ?? null}
                        allowedSubclasses={campaignDetails.allowedContent.subclasses ?? null}
                        onChange={handleAllowedChanges}
                    />
                    <SpellSettings
                        allowed={campaignDetails.allowedContent.spells ?? null}
                        onChange={ids => handleAllowedChange('spells', ids)}
                    />
                    <EquipmentSettings
                        allowed={campaignDetails.allowedContent.equipment ?? null}
                        onChange={ids => handleAllowedChange('equipment', ids)}
                    />
                    <MagicItemSettings
                        allowed={campaignDetails.allowedContent['magic-items'] ?? null}
                        onChange={ids => handleAllowedChange('magic-items', ids)}
                    />
                    {proficiencies.map(({ collection, caption }) => (
                        <CollectionSettings
                            key={collection}
                            collection={collection} caption={caption} noun={collection} compact
                            allowed={campaignDetails.allowedContent[collection] ?? null}
                            onChange={ids => handleAllowedChange(collection, ids)}
                        />
                    ))}
                </div>
            )}
        </div>
        </ReadOnlyContext.Provider>
    )
}
