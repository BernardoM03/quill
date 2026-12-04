import { redirect } from 'react-router'
import { getSessionUser } from '../api/auth'

export async function requireUser({ request }: { request: Request }) {

  const user = await getSessionUser()

  if (!user) {
    const url = new URL(request.url)
    throw redirect(`/login?next=${encodeURIComponent(url.pathname + url.search)}`)
  }

  return user
}