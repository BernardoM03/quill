import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { listMaps, type MapSummary } from '../../api/maps';
import { PageSection } from '../PageSection';
import { AddMapDialog } from './AddMapDialog';
import './Maps.css';

// The campaign page's map list, where the GM can also add maps.
// Players see only public finalized maps, and nothing at all when there are none.
export function CampaignMaps({ campaignId, canEdit }: {
  campaignId: string,
  canEdit: boolean,
}) {
  const navigate = useNavigate();
  const [maps, setMaps] = useState<MapSummary[] | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    listMaps(campaignId).then(setMaps).catch(() => setMaps(null));
  }, [campaignId]);

  if (!maps || (maps.length === 0 && !canEdit)) return null;

  return (
    <PageSection title="Maps" className="campaign-maps">
      {maps.length > 0 ? (
        <ul className="character-list">
          {maps.map(map => (
            <li key={map.id} className="character-row">
              <div className="character-row__info">
                <Link to={`/campaign/${campaignId}/maps/${map.id}`} className="character-row__name">{map.name}</Link>
                <span className="character-row__campaign">Hex map</span>
              </div>
              {map.status === 'draft' && <span className="character-row__badge character-row__badge--warning">Not finalized</span>}
              {canEdit && map.status === 'ready' && (
                <span className="character-row__badge">{map.visibility === 'public' ? 'Public' : 'Private'}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">This campaign has no maps yet.</p>
      )}
      {canEdit && (
        <div className="home-actions">
          <button type="button" className="setting-button" onClick={() => setAdding(true)}>Add map</button>
        </div>
      )}
      {adding && (
        <AddMapDialog campaignId={campaignId}
          onCreated={mapId => navigate(`/campaign/${campaignId}/maps/${mapId}`)}
          onClose={() => setAdding(false)} />
      )}
    </PageSection>
  );
}
