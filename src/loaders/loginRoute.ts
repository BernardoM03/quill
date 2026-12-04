import { redirect, type ActionFunctionArgs } from 'react-router'

import { getSessionUser } from '../api/auth'
import { isSetupNeeded } from '../api/setup'
import { login } from "../api/auth";


export async function loginLoader() {
  const user = await getSessionUser().catch(() => null)
  if (user) return redirect('/')
  const setupNeeded = await isSetupNeeded().catch(() => false)
  return { setupNeeded }
}

export async function loginAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  try {
    await login(String(form.get('username')), String(form.get('password')))
    return redirect('/')
  } catch (err) {
    return { error: errorMessage(err, 'Could not sign in.') }
  }
}

function errorMessage(err: unknown, fallback: string): string {
    const response = (err as { response?: { data?: { error?: string } } }).response;
    return response?.data?.error ?? fallback;
}