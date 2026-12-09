import { Form, useActionData, useNavigation } from 'react-router'

import { CAMPAIGN_NAME_MAX_LENGTH } from '../api/campaigns';
import type { setupCampaignNameAction } from '../loaders/campaignRoute';
import BackButton from "../components/BackButton";
import "../components/campaignSettings/CampaignSettings.css";


export default function CampaignSetup() {
    const actionData = useActionData<typeof setupCampaignNameAction>()
    const busy = useNavigation().state === 'submitting'

    return (
        <div className="page">
            <BackButton/>
            <h1>New Campaign</h1>

            <div className="campaign-name">
                <span className="setting-caption">Campaign Name</span>
                <Form method="post" replace className="campaign-name__form">
                    <input
                        name="name"
                        className="campaign-name__input"
                        aria-label="Campaign name"
                        maxLength={CAMPAIGN_NAME_MAX_LENGTH}
                        required
                        autoFocus
                    />
                    <button type="submit" className="setting-button" disabled={busy}>Create Campaign</button>
                </Form>
                {actionData?.error && <p className="campaign-name__error">{actionData.error}</p>}
            </div>
        </div>
    )
}
