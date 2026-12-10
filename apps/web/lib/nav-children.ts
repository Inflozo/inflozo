// Story 9.1a — a header's drop-downs in the panel: the one sentence the Nav children list says of a child whose Ghost item has
// left the site's navigation (A1's I/O matrix, word for word). Kept here, where `node --test` reaches it.

/** "About is no longer in your Ghost navigation, so its 1 child is not shown." */
export const orphanSentence = (name: string, n: number): string =>
  `${name} is no longer in your Ghost navigation, so its ${n} ${n === 1 ? 'child is' : 'children are'} not shown.`
