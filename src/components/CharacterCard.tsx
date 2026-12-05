import { Link } from 'react-router-dom'

import type { homeLoader } from '../loaders/homeRoute'
import { CharacterPortrait } from './portrait/CharacterPortrait'

export type HomeCharacter = Awaited<ReturnType<typeof homeLoader>>['user']['characters'][number]

export default function CharacterCard({ character }: { character: HomeCharacter }) {
    const sheet = `/characters/${character.id}`


    return (
        <li className="character-row">
            <CharacterPortrait characterId={character.id} name={character.name} version={character.portraitVersion} size={40} />
            <div className="character-row__info">

                <Link to={sheet} className="character-row__name">{character.name}</Link>

                {/* Campaign VS Character Sandbox */}
                {character.campaignId ? (
                    <Link to={`/campaign/${character.campaignId}`} className="character-row__campaign">
                        {character.campaignName}
                    </Link>
                ) : (
                    <span className="character-row__campaign">Character Sandbox</span>
                )}

            </div>


            {character.needsChanges && (
                <Link to={sheet} className="character-row__badge character-row__badge--warning">Needs changes</Link>
            )}

            {character.status === 'pending' && (
                <span className="character-row__badge">Awaiting approval</span>
            )}

            {character.status === 'draft' && (
                <Link to={sheet} className="character-row__badge character-row__badge--warning">Not submitted</Link>
            )}

            {character.status === 'rejected' && (
                <Link to={sheet} className="character-row__badge character-row__badge--warning">Sent back</Link>
            )}

            {character.isActive && (
                <span className="character-row__badge">Active</span>
            )}

        </li>
    )
}
