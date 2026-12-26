type Named = { firstName: string; lastName: string; username: string };

export const fullName = (p: Named) => `${p.firstName} ${p.lastName}`.trim() || p.username;

const shortName = (p: Named) => p.firstName || p.username;

/** "with Bo", "with Bo and Cy" or "with Bo and 2 others" */
export function withNames(people: Named[]): string {
  if (!people.length) return '';
  const [first, second] = people;
  if (people.length === 1) return `with ${shortName(first)}`;
  return `with ${shortName(first)} and ${people.length === 2 ? shortName(second) : `${people.length - 1} others`}`;
}
