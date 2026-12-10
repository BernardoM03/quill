import { Form, useActionData, useLoaderData, useNavigation } from "react-router";

import { PASSWORD_MAX_LENGTH } from "../api/auth";
import type { loginLoader, loginAction } from "../loaders/loginRoute";
import "./Join.css";

// Sign-in for everyone, pointing to the setup link until the admin exists.
export default function Login() {
    const { setupNeeded } = useLoaderData<typeof loginLoader>();
    const actionData = useActionData<typeof loginAction>()
    const busy = useNavigation().state === 'submitting'

    if (setupNeeded) {
        return (
            <div className="page">
                <h1>Set up Quill</h1>
                <p className="muted">
                    Quill needs an admin account first. Open the setup link printed in the server’s output when it started.
                </p>
            </div>
        )
    }

    return (
        <div className="page join">
            <span className="setting-caption">Quill</span>
            <h1>Sign in</h1>
            <Form method="post" className="join__form">
                <label className="join__field">
                    <span className="join__label">Username</span>
                    <input name="username" required autoFocus autoComplete="username" />
                </label>
                <label className="join__field">
                    <span className="join__label">Password</span>
                    <input name="password" type="password" required maxLength={PASSWORD_MAX_LENGTH}
                        autoComplete="current-password" />
                </label>
                <button type="submit" className="setting-button" disabled={busy}>Sign in</button>
            </Form>
            {actionData?.error && <p className="campaign-name__error">{actionData.error}</p>}
            <p className="muted login__hint">New player? Use the invite link from your GM to create an account.</p>
        </div>
    )
}
