import { useEffect, useState } from 'react';

import {
  getClassOption, type CharacterChoice, type ChoicePicks, type ClassDetail, type ClassFeature, type ClassSummary,
  type TakenOptions,
} from '../../api/characters';
import { AbilityIncreaseField } from './AbilityIncreaseField';
import { activeChoices } from './activeChoices';
import { RulesText } from '../RulesText';
import { ChoiceField, PickCarousel } from './PickCard';
import { SpellChoiceField } from './SpellChoiceField';

// The class step, showing one allowed class at a time at the starting level.
// Each card loads the class's features, subclass and choices from the server.
export function ClassStep({ campaignId, level, classes, selected, choices, taken, onSelect, onChoose, errorsFor }: {
  campaignId: string | null;
  level: number;
  classes: ClassSummary[];
  selected: string | null;
  choices: ChoicePicks;
  taken: TakenOptions;
  onSelect: (classId: string) => void;
  onChoose: (choiceId: string, value: string | string[]) => void;
  errorsFor: (field: string) => string[];
}) {
  // Loaded class details, by id, so stepping back and forth doesn't fetch again.
  const [details, setDetails] = useState<Record<string, ClassDetail | 'failed'>>({});
  const current = selected ? classes.find(option => option.id === selected) : classes[0];

  useEffect(() => {
    if (!current || details[current.id]) return;
    let live = true;
    getClassOption(campaignId, current.id, level)
      .then(d => live && setDetails(all => ({ ...all, [current.id]: d })))
      .catch(() => live && setDetails(all => ({ ...all, [current.id]: 'failed' })));
    return () => { live = false; };
  }, [campaignId, current, details, level]);

  if (classes.length === 0) {
    return <p className="muted">This campaign doesn’t allow any classes yet. Ask your GM.</p>;
  }
  if (!current) {
    return (
      <PickCarousel caption="Class" items={classes} selected={selected ?? ''} onSelect={onSelect}>
        <p className="setting-error">This character’s class isn’t allowed in this campaign anymore. Choose another.</p>
      </PickCarousel>
    );
  }
  const detail = details[current.id];

  const field = (choice: CharacterChoice) => choice.kind === 'abilityIncrease' ? (
    <AbilityIncreaseField key={choice.id} choice={choice} field={`classChoice:${choice.id}`} value={choices[choice.id]}
      onChoose={onChoose} errors={errorsFor(`classChoice:${choice.id}`)} />
  ) : choice.kind === 'spells' ? (
    <SpellChoiceField key={choice.id} choice={choice} value={choices[choice.id]}
      onChoose={onChoose} errors={errorsFor(`classChoice:${choice.id}`)} />
  ) : (
    <ChoiceField key={choice.id} choice={choice} field={`classChoice:${choice.id}`} value={choices[choice.id]}
      taken={taken} onChoose={onChoose}
      errors={errorsFor(`classChoice:${choice.id}`)} />
  );
  const featureList = (features: ClassFeature[]) => (
    <dl className="pick-card__entries" data-terms>
      {features.map(feature => (
        <div key={`${feature.id}@${feature.level}`} className="pick-entry">
          <dt>{feature.name}<span className="pick-entry__level">Level {feature.level}</span></dt>
          <dd>
            <RulesText>{feature.description || feature.shortDescription}</RulesText>
            {activeChoices(feature.choices, choices).map(field)}
          </dd>
        </div>
      ))}
    </dl>
  );

  const subclass = detail && detail !== 'failed'
    ? detail.subclasses.find(option => option.id === choices[detail.subclassChoice?.id ?? '']) : undefined;

  return (
    <>
      <PickCarousel caption="Class" items={classes} selected={current.id} onSelect={onSelect}>
        <header className="pick-card__header">
          <h2>{current.name}</h2>
          <span className="setting-hint">Level {level}{current.hitDie ? ` · Hit Die d${current.hitDie}` : ''}</span>
        </header>

        {!detail && <p className="muted">Loading…</p>}
        {detail === 'failed' && <p className="setting-error">Couldn’t load this class. Try again.</p>}
        {detail && detail !== 'failed' && (
          <>
            <dl className="pick-card__facts" data-terms>
              <dt>Primary ability</dt><dd>{detail.primaryAbility.join(' or ') || '—'}</dd>
              <dt>Saving throws</dt><dd>{detail.savingThrows.join(', ') || '—'}</dd>
              <dt>Armor</dt><dd>{detail.armor.join(', ') || 'None'}</dd>
              <dt>Weapons</dt><dd>{detail.weapons.join(', ') || 'None'}</dd>
              {detail.tools.length > 0 && <><dt>Tools</dt><dd>{detail.tools.join(', ')}</dd></>}
            </dl>

            {detail.choices.map(field)}

            <h3 className="pick-card__section-title">Features</h3>
            {featureList(detail.features)}

            {detail.subclassChoice ? (
              <>
                <h3 className="pick-card__section-title">Subclass</h3>
                {field(detail.subclassChoice)}
                {subclass && (
                  <>
                    {subclass.description && <RulesText className="pick-card__intro">{subclass.description}</RulesText>}
                    {featureList(subclass.features)}
                  </>
                )}
              </>
            ) : detail.subclassLevel && (
              <p className="setting-hint">You choose a subclass at level {detail.subclassLevel}.</p>
            )}
          </>
        )}
      </PickCarousel>
      {errorsFor('class').map(message => <p key={message} className="campaign-name__error">{message}</p>)}
    </>
  );
}
