import { ProfileDetailClient } from '@/app/s/[tenant]/_components/profiles/ProfileDetailClient';
import { ProfileDetailWrapper } from '@/app/s/[tenant]/_components/profiles/ProfileDetailWrapper';
import { SharePageProfileWithCandidate } from '@/lib/data/sharePages/sharePageTypes';

interface SharePageProfilePanelProps {
  orgId: string;
  profileId: string;
  profiles: SharePageProfileWithCandidate[];
}

// The panel only opens for a profile that is on this page: the id comes from the URL,
// so anything else gets the not-found panel without being loaded. That panel is what
// ProfileDetailClient shows when it has no profile; the empty lists only satisfy its
// required props.
export const SharePageProfilePanel = ({
  orgId,
  profileId,
  profiles,
}: SharePageProfilePanelProps) => {
  const profile = profiles.find(({ id }) => id === profileId);

  if (!profile) {
    return <ProfileDetailClient education={[]} experiences={[]} />;
  }

  return (
    <ProfileDetailWrapper
      orgId={orgId}
      profileId={profileId}
      candidateName={profile.candidateName}
    />
  );
};
