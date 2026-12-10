import { Form, useSearchParams, useNavigation, useActionData } from "react-router";

import { PASSWORD_MAX_LENGTH, USERNAME_PATTERN } from "../api/auth";
import type { setupAction } from "../loaders/setupRoute";
import "./Join.css";

// First-run admin creation, opened from the one-time link the server prints.
export default function Setup() {
    const [searchParams] = useSearchParams();
    const actionData = useActionData<typeof setupAction>()
    const token = searchParams.get('token') ?? ''
    const busy = useNavigation().state === 'submitting'

    if (!token) {
        return (
            <div className="page">
                <h1>Set up Quill</h1>
                <p className="muted">
                    Open the setup link printed in the server’s output when it started. It includes a one-time code.
                </p>
            </div>
        )
    }

    return (
        <div className="page join">
            <span className="setting-caption">First-time setup</span>
            <h1>Create the admin account</h1>
            <p className="muted">The admin hosts this server and can create campaigns and invite players.</p>
            <Form method="post" className="join__form">
                <input type="hidden" name="token" value={token} />
                <label className="join__field">
                    <span className="join__label">Username</span>
                    <input name="username" required autoFocus autoComplete="username" pattern={USERNAME_PATTERN}
                     title="3–32 letters, numbers, dots, dashes or underscores" />
                </label>
                <label className="join__field">
                    <span className="join__label">Display name <span className="muted">(optional)</span></span>
                    <input name="displayName" maxLength={64} autoComplete="nickname" />
                </label>
                <label className="join__field">
                    <span className="join__label">Password</span>
                    <input name="password" type="password" required maxLength={PASSWORD_MAX_LENGTH}
                        autoComplete="new-password" />
                </label>
                <label className="join__field">
                    <span className="join__label">Confirm password</span>
                    <input name="confirm" type="password" required maxLength={PASSWORD_MAX_LENGTH}
                        autoComplete="new-password" />
                </label>
                <button type="submit" className="setting-button" disabled={busy}>Create admin account</button>
            </Form>
            {actionData?.error && <p className="campaign-name__error">{actionData.error}</p>}
        </div>
    )
}
