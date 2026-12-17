export type RequestEmailProfile = {
  title: string;
  refCode: string;
  candidateName: string;
  owner: string | null;
  link: string;
};

type RequestEmailInput = {
  visitor: { name: string; email: string; company: string | null; note: string | null };
  profiles: RequestEmailProfile[];
  unavailableCount: number;
  sharePageTitle: string | null;
};

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? '' : 's'}`;

export const buildRequestEmail = ({
  visitor,
  profiles,
  unavailableCount,
  sharePageTitle,
}: RequestEmailInput) => {
  const isInterviewRequest = profiles.length + unavailableCount > 0;

  let subject = isInterviewRequest ? 'New interview request' : 'New contact request';
  if (profiles.length) subject += `: ${plural(profiles.length, 'profile')}`;

  const lines = [
    `${visitor.name} <${visitor.email}> ${
      isInterviewRequest ? 'asked for an interview' : 'sent a message through Contact us'
    }.`,
  ];

  if (visitor.company) lines.push(`Company: ${visitor.company}`);
  if (sharePageTitle) lines.push(`Sent from the share page: ${sharePageTitle}`);
  if (visitor.note) lines.push('', 'Note:', visitor.note);

  if (profiles.length) {
    lines.push('', 'Profiles:');

    profiles.forEach((profile, index) => {
      if (index > 0) lines.push('');

      lines.push(
        `${index + 1}. ${profile.title} (ref ${profile.refCode})`,
        `   Candidate: ${profile.candidateName}`,
        `   Owner: ${profile.owner ?? 'not assigned'}`,
        `   ${profile.link}`,
      );
    });
  }

  if (unavailableCount > 0) {
    lines.push(
      '',
      `${plural(unavailableCount, 'requested profile')} could not be found.`,
    );
  }

  lines.push('', `Replying to this email goes straight to ${visitor.name}.`);

  return { subject, text: lines.join('\n') };
};
