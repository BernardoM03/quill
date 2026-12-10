import { redirect, type ActionFunctionArgs } from 'react-router'

import { completeSetup, isSetupNeeded } from '../api/setup'

export async function setupLoader() {
  const setupNeeded = await isSetupNeeded().catch(() => false)
  if (!setupNeeded) return redirect('/')
}

export async function setupAction({ request }: ActionFunctionArgs) {
    const form = await request.formData()
    const username = String(form.get('username'))
    const password = String(form.get('password'))
    const confirm = String(form.get('confirm'))
    const token = String(form.get('token'))
    const displayName = String(form.get('displayName'))

    if (password !== confirm) {
        return { error: 'Passwords do not match.' }
    }
    
    try {
        await completeSetup(token, username, password, displayName.trim() || undefined)
        return redirect('/')
      } catch (err) {
        return { error: errorMessage(err, 'Could not create admin account.') }
      }
}

function errorMessage(err: unknown, fallback: string): string {
    const response = (err as { response?: { data?: { error?: string } } }).response;
    return response?.data?.error ?? fallback;
}