const LEVEL_LABELS = ['Cantrip', '1st level', '2nd level', '3rd level', '4th level', '5th level', '6th level', '7th level', '8th level', '9th level'];

export const titleCase = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

// "3rd level · Evocation" for a scroll's spell.
export function scrollLevel(scroll: { spellLevel: number, school: string | null }): string {
  return [LEVEL_LABELS[scroll.spellLevel], scroll.school && titleCase(scroll.school)].filter(Boolean).join(' · ');
}
