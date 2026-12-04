import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getSessionUser } from '../api/auth';

import { CampaignNameSettings } from "../components/campaignSettings/CampaignNameSettings";
import BackButton from "../components/BackButton";
import type { CampaignDetails } from '../datatypes/campaignDetails';


export default function CampaignSetup() {
    const { campaignID } = useParams();
    const navigate = useNavigate();
    const [campaignDetails, setCampaignDetails] = useState<CampaignDetails | null>(null)

    function handleRenamed(name: string) {
        if (campaignDetails) setCampaignDetails({ ...campaignDetails, name })
    }

    // Creating a campaign is admin-only, so others see a message instead of a form the server would refuse.
    const [isAdmin, setIsAdmin] = useState<boolean | undefined>(undefined)
    useEffect(() => {
        getSessionUser().then(user => setIsAdmin(user?.isAdmin ?? false)).catch(() => setIsAdmin(false))
    }, [])

    if (isAdmin === false) {
        return (
            <div className="page">
                <BackButton/>
                <h1>New Campaign</h1>
                <p className="muted">Only the admin can create campaigns.</p>
                <Link to="/" className="setting-button">Go home</Link>
            </div>
        )
    }

    return (
        <div className="page">
            <BackButton/>
            <h1>New Campaign</h1>
            <CampaignNameSettings
                key={campaignID ?? 'new'}
                name={campaignDetails?.name ?? null} onRenamed={handleRenamed}
                onCreated={created => navigate(`/campaign/${created.id}/settings`, { replace: true })}
            />
        </div>
    )
}
