import { redirect } from 'react-router'
import { getSessionUser } from '../api/auth'

export async function requireAdmin() {

  const user = await getSessionUser()

  if (!user?.isAdmin) {
    throw redirect(`/`)
  }
}