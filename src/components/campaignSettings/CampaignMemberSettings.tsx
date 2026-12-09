import { useState } from "react";
import { useRevalidator } from "react-router";

import { removeMember, type CampaignMember } from "../../api/campaigns";
import TypeToConfirmDialog from "../TypeToConfirmDialog";
import "./CampaignSettings.css";
import { useReadOnly } from "./ReadOnly";

export function CampaignMemberSettings({ campaignId, members }: {
    campaignId: string,
    members: CampaignMember[] | null,
}) {
    const [removing, setRemoving] = useState<CampaignMember | null>(null)
    const { revalidate } = useRevalidator()
    const readOnly = useReadOnly()

    function handleRemoved() {
        setRemoving(null)
        return revalidate()
    }

    const players = members?.filter(member => member.role === 'player').length ?? 0

    return (
        <div className="setting-section">
            <span className="setting-caption">Members</span>

            {!members && <p className="setting-error">Could not load members.</p>}

            {members && players === 0 && (
                <p className="muted">No players yet. Create an invite link above to bring some in.</p>
            )}

            {members && members.length > 0 && (
                <ul className="member-list">
                    {members.map(member => (
                        <li key={member.userId} className="member">
                            <div className="member__info">
                                <span className="member__name">
                                    {member.displayName} <span className="muted">({member.username})</span>
                                </span>
                                <span className="setting-hint">
                                    {member.role === 'gm' ? 'GM' : 'Player'}
                                </span>
                            </div>
                            {member.role === 'player' && !readOnly && (
                                <button type="button" className="setting-button setting-button--quiet member__remove"
                                    onClick={() => setRemoving(member)}>
                                    Remove
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {removing && (
                <TypeToConfirmDialog
                    title={`Remove ${removing.displayName}?`}
                    phrase={removing.username}
                    confirmLabel="Remove Player"
                    busyLabel="Removing…"
                    onConfirm={() => removeMember(campaignId, removing.userId).then(handleRemoved)}
                    onClose={() => setRemoving(null)}
                >
                    <div className="delete-dialog__body">
                        <p>Their account isn’t affected, and their characters from this campaign will be moved to their Character Sandbox.</p>
                    </div>
                </TypeToConfirmDialog>
            )}
        </div>
    )
}
