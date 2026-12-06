export const getSearchTerms = (search = '') => search.split(/\s+/).filter(Boolean);

const includesTerm = (value: string, term: string) =>
  value.toLowerCase().includes(term.toLowerCase());

// the table shows only the first title, so the one that explains a match has to lead
export const sortProfilesBySearchMatch = <T extends { title: string }>(
  profiles: T[],
  { firstName, lastName }: { firstName: string; lastName: string },
  searchTerms: string[],
) => {
  // words the name doesn't cover have to be explained by a title
  const titleTerms = searchTerms.filter(
    (term) => !includesTerm(firstName, term) && !includesTerm(lastName, term),
  );
  const countHits = ({ title }: T) =>
    titleTerms.filter((term) => includesTerm(title, term)).length;

  return profiles.toSorted((a, b) => countHits(b) - countHits(a));
};
