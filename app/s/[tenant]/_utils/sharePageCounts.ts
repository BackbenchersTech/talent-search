const describeShareCount = (count: number) =>
  count === 1
    ? { phrase: '1 share page', pronoun: 'it' }
    : { phrase: `${count} share pages`, pronoun: 'them' };

export const sharePageRemovalNotice = (count: number) => {
  const { phrase, pronoun } = describeShareCount(count);

  return `On ${phrase}. It will be removed from ${pronoun} and will not be added back to ${pronoun} if you republish.`;
};

export const candidateSharePageRemovalNotice = (count: number) => {
  const { phrase, pronoun } = describeShareCount(count);

  return `Their profiles are on ${phrase}. They will be removed from ${pronoun} and will not be added back to ${pronoun} if you republish.`;
};

export const sharePageDeleteNotice = (count: number) => {
  const { phrase, pronoun } = describeShareCount(count);

  return `It is on ${phrase} and will be removed from ${pronoun}.`;
};

export const sharePageRemovedMessage = (count: number) =>
  `Removed from ${describeShareCount(count).phrase}.`;
