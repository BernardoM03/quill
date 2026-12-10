// Display helpers for spell lists, while the spell rules themselves live on the server.
type Named = { id: string; name: string };

// Short class tags using the first letter, or two letters when classes share one (Warlock "Wa", Wizard "Wi").
export function classTags(classes: Named[]): Map<string, string> {
  const firstLetters = classes.map(classEntry => classEntry.name[0]);
  return new Map(classes.map(classEntry => {
    const shared = firstLetters.filter(letter => letter === classEntry.name[0]).length > 1;
    return [classEntry.id, shared ? classEntry.name.slice(0, 2) : classEntry.name[0]];
  }));
}
