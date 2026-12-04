import { useState } from 'react'
import { useFetcher, useNavigate } from 'react-router-dom'

import { shortCampaignId } from '../api/campaigns'
import type { HomeActionResult } from '../loaders/homeRoute'
import type { Campaign } from '../datatypes/campaign'
import DeleteCampaignDialog from './DeleteCampaignDialog'
import { Glyph } from './Glyph'
import './CampaignCard.css'

// Deleting goes through the home route's action; once the loaders rerun, this card is gone.
export default function CampaignCard({ campaign }: { campaign: Campaign }) {
  const navigate = useNavigate()
  const [deleteConfirmation, setDeleteConfirmation] = useState(false)
  const fetcher = useFetcher<HomeActionResult>()
  const result = fetcher.state === 'idle' ? fetcher.data : undefined

  // Edit and delete are GM-only
  const isGm = campaign.role !== 'player'

  return (
    <div className="campaign-card">
      <div className="campaign-card__head">
        <div className="campaign-card__body">
          <h3 className="campaign-card__title">{campaign.name}</h3>
          <span className="campaign-card__id">#{shortCampaignId(campaign.id)}</span>
        </div>
        {isGm && <button
          className="campaign-card__delete"
          aria-label={`Delete ${campaign.name}`}
          onClick={() => setDeleteConfirmation(true)}
        >
          <Glyph name="trash" size={14} />
        </button>}
      </div>
      <div className="campaign-card__actions">
        <button
          className="setting-button"
          aria-label={`Open ${campaign.name}`}
          onClick={() => navigate(`/campaign/${campaign.id}`)}
        >
          Open
        </button>
        {/* The same page serves as settings for the GM and read-only Campaign Information for players. */}
        <button
          className="setting-button setting-button--quiet"
          aria-label={`${isGm ? 'Edit' : 'View'} ${campaign.name}`}
          onClick={() => navigate(`/campaign/${campaign.id}/settings`)}
        >
          {isGm ? 'Edit' : 'Info'}
        </button>
      </div>
      {deleteConfirmation && (
        <DeleteCampaignDialog
          id={campaign.id}
          name={campaign.name}
          onClose={() => setDeleteConfirmation(false)}
          busy={fetcher.state !== 'idle'}
          error={result && !result.ok ? result.error : null}
          onConfirm={() => fetcher.submit({ intent: 'delete-campaign', id: campaign.id }, { method: 'post', action: '/' })}
        />
      )}
    </div>
  )
}
