import type { CampaignRules, CampaignRuleLimits } from '../../datatypes/campaignRules';
import { PageSection } from '../PageSection';
import { ChoiceRow, type ChoiceOption } from './ChoiceRow';
import { NumberRow } from './NumberRow';
import { SharedScoresRow } from './SharedScoresRow';
import { Toggle } from './Toggle';

const ABILITY_METHODS: ChoiceOption<CampaignRules['abilityScoreMethod']>[] = [
  { value: 'standardArray', label: 'Standard Array', hint: 'Assign 15, 14, 13, 12, 10, 8.' },
  { value: 'pointBuy', label: 'Point Buy', hint: 'Spend points on scores from 8 to 15.' },
  { value: 'roll', label: 'Roll', hint: 'Roll 4d6 and drop the lowest, six times.' },
  { value: 'manual', label: 'Manual', hint: 'Players enter their scores directly.' },
  { value: 'sharedManual', label: 'Shared Manual', hint: 'You set six scores; every player assigns them as they like.' },
];

const ADVANCEMENT_OPTIONS: ChoiceOption<CampaignRules['advancement']>[] = [
  { value: 'milestone', label: 'Milestone', hint: 'The DM sets the party level.' },
  { value: 'xp', label: 'EXP', hint: 'Characters level up from experience points.' },
];

const HIT_POINT_OPTIONS: ChoiceOption<CampaignRules['hitPoints']>[] = [
  { value: 'manual', label: 'Manual', hint: 'Players roll or enter hit points each level.' },
  { value: 'automatic', label: 'Automatic', hint: 'Each level gives the hit die’s fixed average.' },
];

const EQUIPMENT_OPTIONS: ChoiceOption<CampaignRules['startingEquipment']>[] = [
  { value: 'choice', label: 'Player’s Choice', hint: 'Players pick the equipment or the gold for each class and background.' },
  { value: 'equipment', label: 'Equipment', hint: 'Everyone takes the equipment packages.' },
  { value: 'gold', label: 'Gold', hint: 'Everyone takes the gold and buys their own gear.' },
];

const ORIGIN_FEAT_OPTIONS: ChoiceOption<CampaignRules['originFeat']>[] = [
  { value: 'background', label: 'From Background', hint: 'Players take the feat their background grants.' },
  { value: 'any', label: 'Any', hint: 'Players pick any Origin feat.' },
];

const PARTY_VISIBILITY_OPTIONS: ChoiceOption<CampaignRules['partyVisibility']>[] = [
  { value: 'full', label: 'Full', hint: 'Players can open each other’s full sheets (never their notes).' },
  { value: 'limited', label: 'Limited', hint: 'Players see only each other’s name, species, class, level, hit points and conditions.' },
  { value: 'misleading', label: 'Misleading', hint: 'As Limited, but each player can show the party a false name, species and class. You always see the truth.' },
];

export function RulesSettings({ rules, limits, onChange }: {
  rules: CampaignRules;
  limits: CampaignRuleLimits;
  onChange: (changed: Partial<CampaignRules>) => void; // only the rules that changed
}) {
  

  return (
    <section className="rules-settings">
      <PageSection title="Character Options">
        <div className="rules-list">
          <Toggle label="Optional Class Features" hint="Classes can take their optional features." checked={rules.optionalClassFeatures} onChange={() => onChange({ optionalClassFeatures: !rules.optionalClassFeatures })} />
          <Toggle label="Customize Your Origin" hint="Players may move their ability score increases and swap origin proficiencies." checked={rules.customizeOrigin} onChange={() => onChange({ customizeOrigin: !rules.customizeOrigin })} />
          <Toggle label="Use Prerequisites: Feats" hint="Feats require their prerequisites to be met." checked={rules.featPrerequisites} onChange={() => onChange({ featPrerequisites: !rules.featPrerequisites })} />
          <Toggle label="Allow Multiclassing" hint="Characters can take levels in more than one class." checked={rules.allowMulticlass} onChange={() => onChange({ allowMulticlass: !rules.allowMulticlass })} />
          {rules.allowMulticlass && (
            <Toggle className="rules-subrow" label="Use Prerequisites: Multiclass" hint="Multiclassing requires the ability score minimums." checked={rules.multiclassPrerequisites} onChange={() => onChange({ multiclassPrerequisites: !rules.multiclassPrerequisites })} />
          )}
        </div>
      </PageSection>

      <PageSection title="Ability Scores">
        <div className="rules-list">
          <ChoiceRow label="Method" value={rules.abilityScoreMethod} options={ABILITY_METHODS} onChange={abilityScoreMethod => onChange({ abilityScoreMethod })} />
          {rules.abilityScoreMethod === 'pointBuy' && (
            <NumberRow
              label="Point Budget"
              hint="Points each player can spend. The standard budget is 27."
              value={rules.pointBuyBudget}
              min={limits.pointBuyBudget.min}
              max={limits.pointBuyBudget.max}
              subrow
              onChange={pointBuyBudget => onChange({ pointBuyBudget })}
            />
          )}
          {rules.abilityScoreMethod === 'sharedManual' && (
            <SharedScoresRow
              scores={rules.sharedScores}
              range={limits.sharedScore}
              onChange={sharedScores => onChange({ sharedScores })}
            />
          )}
        </div>
      </PageSection>

      <PageSection title="Progression">
        <div className="rules-list">
          <ChoiceRow label="Advancement Type" value={rules.advancement} options={ADVANCEMENT_OPTIONS} onChange={advancement => onChange({ advancement })} />
          {rules.advancement === 'milestone' && (
            <NumberRow
              label="Current Level"
              hint="New characters start at this level."
              value={rules.milestoneLevel}
              min={1}
              max={limits.maxLevel}
              subrow
              onChange={milestoneLevel => onChange({ milestoneLevel })}
            />
          )}
          <ChoiceRow label="Hit Point Type" value={rules.hitPoints} options={HIT_POINT_OPTIONS} onChange={hitPoints => onChange({ hitPoints })} />
        </div>
      </PageSection>

      <PageSection title="Inventory">
        <div className="rules-list">
          <Toggle label="Encumbrance" hint="Track carrying capacity and apply encumbered penalties." checked={rules.encumbrance} onChange={() => onChange({ encumbrance: !rules.encumbrance })} />
          <Toggle label="Ignore Coin Weight" hint="Coins add nothing to carried weight." checked={rules.ignoreCoinWeight} onChange={() => onChange({ ignoreCoinWeight: !rules.ignoreCoinWeight })} />
          <Toggle label="Scroll Approval" hint="You approve each spell scroll a player uses before it’s used up. When off, it’s used at once and you’re told." checked={rules.scrollApproval} onChange={() => onChange({ scrollApproval: !rules.scrollApproval })} />
        </div>
      </PageSection>

      <PageSection title="Character Creation">
        <div className="rules-list">
          <ChoiceRow label="Starting Equipment" value={rules.startingEquipment} options={EQUIPMENT_OPTIONS} onChange={startingEquipment => onChange({ startingEquipment })} />
          <ChoiceRow label="Origin Feat" value={rules.originFeat} options={ORIGIN_FEAT_OPTIONS} onChange={originFeat => onChange({ originFeat })} />
          <Toggle label="Character Approval" hint="New characters wait for the DM to approve them before they can be played." checked={rules.characterApproval} onChange={() => onChange({ characterApproval: !rules.characterApproval })} />
          <Toggle label="Character Swap Approval" hint="Players wait for the DM to approve before switching their active character to another one." checked={rules.characterSwapApproval} onChange={() => onChange({ characterSwapApproval: !rules.characterSwapApproval })} />
        </div>
      </PageSection>

      <PageSection title="Party">
        <div className="rules-list">
          <ChoiceRow label="Party Visibility" value={rules.partyVisibility} options={PARTY_VISIBILITY_OPTIONS} onChange={partyVisibility => onChange({ partyVisibility })} />
        </div>
      </PageSection>
    </section>
  );
}
