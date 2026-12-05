import { listDrafts } from '../api/drafts'
import { getUser } from '../api/users'

// The home page's data, loaded before it renders.
export async function homeLoader() {
  const [user, drafts] = await Promise.all([getUser(), listDrafts()])
  return { user, drafts }
}
