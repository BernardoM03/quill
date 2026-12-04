import type { ActionFunctionArgs } from 'react-router-dom'

import { deleteCampaign } from '../api/campaigns'
import { deleteDraft, listDrafts } from '../api/drafts'
import { getUser } from '../api/users'

// The home page's data, loaded before it renders.
export async function homeLoader() {
  const [user, drafts] = await Promise.all([getUser(), listDrafts()])
  return { user, drafts }
}

export type HomeActionResult = { ok: true } | { ok: false, error: string }

// <App />'s actions to delete drafts or campaigns
export async function homeAction({ request }: ActionFunctionArgs): Promise<HomeActionResult> {
  const form = await request.formData()
  const id = String(form.get('id'))
  try {
    switch (form.get('intent')) {
      case 'discard-draft':   await deleteDraft(id); break
      case 'delete-campaign': await deleteCampaign(id); break
      default: return { ok: false, error: 'Unknown action.' }
    }
    return { ok: true }
  } catch (err) {
    const message = (err as { response?: { data?: { error?: string } } }).response?.data?.error
    return { ok: false, error: message ?? 'Something went wrong.' }
  }
}
