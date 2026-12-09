import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'

import { CAMPAIGN_NAME_MAX_LENGTH, createCampaign, getCampaign, getMembers, updateCampaignDescription, updateCampaignName } from '../api/campaigns'
import { getInvites } from '../api/invites'

const INVALID_NAME = `Name must be 1–${CAMPAIGN_NAME_MAX_LENGTH} characters and cannot contain control characters.`

// Null when the campaign is gone or the user isn't a member. Invites are GM-only; members and invites are null if they fail to load.
export async function campaignSettingsLoader({ params }: LoaderFunctionArgs) {
    const id = params.campaignID as string
    const campaign = await getCampaign(id).catch(() => null)
    if (!campaign) return null
    const [members, invites] = await Promise.all([
        getMembers(id).catch(() => null),
        campaign.role === 'player' ? Promise.resolve(null) : getInvites(id).catch(() => null),
    ])
    return { campaign, members, invites }
}

export async function setupCampaignNameAction({ request }: ActionFunctionArgs) {
    const form = await request.formData()
    const name = String(form.get('name'))
    if (!name) return { error: INVALID_NAME }

    try {
        const created = await createCampaign(name)
        return redirect(`/campaign/${created.id}/settings`)
    } catch (err) {
        return { error: errorMessage(err, 'Could not create campaign.') }
    }
}

export async function campaignSettingsNameAction({ request, params }: ActionFunctionArgs) {
    const form = await request.formData()
    const name = String(form.get('name'))
    if (!name) return { error: INVALID_NAME }

    try {
        await updateCampaignName(params.campaignID as string, name)
        return { ok: true as const }
    } catch (err) {
        return { error: errorMessage(err, 'Could not save name.') }
    }
}

export async function campaignSettingsDescriptionAction({ request, params }: ActionFunctionArgs) {
    const form = await request.formData()
    const description = String(form.get('description') ?? '')

    try {
        await updateCampaignDescription(params.campaignID as string, description)
        return { ok: true as const }
    } catch (err) {
        return { error: errorMessage(err, 'Could not save description.') }
    }
}

function errorMessage(err: unknown, fallback: string): string {
    const response = (err as { response?: { data?: { error?: string } } }).response;
    return response?.data?.error ?? fallback;
}
