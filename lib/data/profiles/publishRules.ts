import { Candidate, CandidateStatus } from '@/lib/data/candidates/candidateTypes';
import { Experience } from '@/lib/data/experiences/experienceTypes';
import { Profile } from './profileTypes';

export type PublishRequirement =
  'billRate' | 'experience' | 'availability' | 'activeCandidate';

export const getMissingPublishRequirements = ({
  profile,
  candidate,
  experiences,
}: {
  profile: Profile;
  candidate?: Candidate;
  experiences: Experience[];
}) => {
  const requirements: [PublishRequirement, boolean][] = [
    ['billRate', profile.billRateMin != null],
    ['experience', experiences.length > 0],
    ['availability', Boolean(candidate?.availableFrom)],
    ['activeCandidate', candidate?.status === CandidateStatus.ACTIVE],
  ];

  return requirements.filter(([, isMet]) => !isMet).map(([requirement]) => requirement);
};
