import type { CharacterChoice, ChoicePicks } from '../../api/characters';

// The choices that apply given the picks so far, where conditional ones appear once their trigger is picked.
// The server sets the conditions, and this only reads them.
export function activeChoices(choices: CharacterChoice[], picks: ChoicePicks): CharacterChoice[] {
  return choices.filter(choice => {
    if (!choice.condition) return true;
    const picked = picks[choice.condition.choice];
    return picked === choice.condition.option || (Array.isArray(picked) && picked.includes(choice.condition.option));
  });
}
