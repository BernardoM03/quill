import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'

import { CAMPAIGN_NAME_MAX_LENGTH, createCampaign, getCampaign, updateCampaignName } from '../api/campaigns'

const INVALID_NAME = `Name must be 1–${CAMPAIGN_NAME_MAX_LENGTH} characters and cannot contain control characters.`

export async function campaignSettingsLoader({ params }: LoaderFunctionArgs) {
    return getCampaign(params.campaignID as string).catch(() => null)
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

export async function campaignSettingsAction({ request, params }: ActionFunctionArgs) {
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

function errorMessage(err: unknown, fallback: string): string {
    const response = (err as { response?: { data?: { error?: string } } }).response;
    return response?.data?.error ?? fallback;
}
