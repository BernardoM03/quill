import { Link, useFetcher, useLoaderData } from 'react-router-dom'
import { useEffect, useState } from 'react'

import type { DraftSummary } from './api/drafts'
import SignOutButton from './components/SignOutButton'
import CampaignCard from './components/CampaignCard'
import CharacterCard from './components/CharacterCard'
import DraftCard from './components/DraftCard'
import ConfirmDialog from './components/ConfirmDialog'
import LegalFooter from './components/LegalFooter'
import type { homeLoader, HomeActionResult } from './loaders/homeRoute'

import './App.css'

// The home page with the user's campaigns, characters and unfinished drafts.
export default function App() {
  const { user, drafts } = useLoaderData<typeof homeLoader>()
  const [discarding, setDiscarding] = useState<DraftSummary | null>(null)

  const hasCampaigns = Boolean(user?.campaigns?.length)
  const hasCharacters = Boolean(user.characters?.length)

  return (
    <div className="page">
      {/* HEADER */}
      <header className="home-header">
        <h1>Quill</h1>
        <div className="home-header__account">
          {user.isAdmin && <Link to="/admin" className="home-header__name" title='Admin settings'>Admin</Link>}
          <Link to="/account" className="home-header__name" title="Account settings">{user.name}</Link>
          <SignOutButton />
        </div>
      </header>

      {/* CAMPAIGNS SECTION */}
      <div className="setting-section">
        <span className="setting-caption">Your Campaigns</span>

        {hasCampaigns ? (
          <div>
            <div className="campaign-grid-wrap">
              <div className="campaign-grid">
                {user.campaigns.map(campaign => (
                  <CampaignCard key={campaign.id} campaign={campaign} />
                ))}
              </div>
            </div>
            {/* ONLY THE ADMIN CAN CREATE CAMPAIGNS */}
            {user.isAdmin && (
              <div className="home-actions">
                <Link to="/campaign/setup" className="setting-button">New Campaign</Link>
              </div>
            )}
          </div>
        ) : (
          user.isAdmin ? (
            <div>
              <p className="muted">You don't have any campaigns yet.</p>
              <div className="home-actions">
                <Link to="/campaign/setup" className="setting-button">Set Up Your First Campaign</Link>
              </div>
            </div>
          ) : (
            <p className="muted">You aren't in any campaigns yet. Ask your GM for an invite link.</p>
          )
        )}
      </div>

      {/* CHARACTERS */}
      <div className="setting-section">
        <span className="setting-caption">Your Characters</span>

        {hasCharacters ? (
          <ul className="character-list">
            {user.characters.map(character => (
              <CharacterCard key={character.id} character={character} />
            ))}
          </ul>
        ) : (
          <p className="muted">You don't have any characters yet.</p>
        )}


        {drafts.length > 0 && (
          <div>
            <span className="setting-caption character-drafts__caption">Unfinished</span>
            <ul className="character-list">
              {drafts.map(draft => (
                <DraftCard key={draft.id} draft={draft} onDiscard={setDiscarding} />
              ))}
            </ul>
          </div>
        )}
        {discarding && (
          <DiscardDraftDialog draft={discarding} onClose={() => setDiscarding(null)} />
        )}
        <div className="home-actions">
          <Link to="/characters/new" className="setting-button">Create Character</Link>
        </div>
      </div>

      {/* FOOTER */}
      <LegalFooter />
    </div>
  )
}

// Owns its fetcher, so each opening starts without a previous attempt's error.
// On success the reloaded drafts no longer include this one, and the dialog closes.
function DiscardDraftDialog({ draft, onClose }: { draft: DraftSummary, onClose: () => void }) {
  const fetcher = useFetcher<HomeActionResult>()
  const result = fetcher.state === 'idle' ? fetcher.data : undefined
  useEffect(() => {
    if (result?.ok) onClose()
  }, [result, onClose])
  return (
    <ConfirmDialog title="Discard this draft?" confirmLabel="Discard" busyLabel="Discarding…" danger
      busy={fetcher.state !== 'idle'}
      error={result && !result.ok ? result.error : null}
      onConfirm={() => fetcher.submit({ intent: 'discard-draft', id: draft.id }, { method: 'post', action: '/' })}
      onClose={onClose}>
      <p>{draft.name || 'This unnamed character'} and everything chosen for it so far will be gone.</p>
    </ConfirmDialog>
  )
}
