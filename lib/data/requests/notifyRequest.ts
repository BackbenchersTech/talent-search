import { createCandidateId } from '@/lib/data/candidates/candidateTransforms';
import { createProfileId, createRefCode } from '@/lib/data/profiles/profileTransforms';
import { sendEmail } from '@/lib/email/sendEmail';
import { withCandidateSdrsRepo } from '@/lib/repos/candidateSdrs';
import { withMembershipsRepo } from '@/lib/repos/memberships';
import { withProfilesRepo } from '@/lib/repos/profiles';
import { withSharePagesRepo } from '@/lib/repos/sharePages';
import { tenantUrlForHost } from '@/lib/tenancy/paths';
import { buildRequestEmail } from './requestEmail';

type Person = { name: string | null; email: string };

type NotifyRequestInput = {
  orgId: string;
  tenant: string;
  host: string;
  visitor: { name: string; email: string; company: string | null; note: string | null };
  profileIds: string[];
  sharePageId: string | null;
  unavailableCount: number;
};

const formatPerson = ({ name, email }: Person) => (name ? `${name} <${email}>` : email);

export const notifyRequest = async ({
  orgId,
  tenant,
  host,
  visitor,
  profileIds,
  sharePageId,
  unavailableCount,
}: NotifyRequestInput) => {
  try {
    const [profileRows, sharePage] = await Promise.all([
      withProfilesRepo(orgId, (repo) => repo.getWithCandidateNamesByIds(profileIds)),
      sharePageId
        ? withSharePagesRepo(orgId, (repo) => repo.getById(sharePageId))
        : undefined,
    ]);

    const sdrs = await withCandidateSdrsRepo(orgId, (repo) =>
      repo.getWithUsersByCandidateIds([
        ...new Set(profileRows.map((p) => p.candidateId)),
      ]),
    );
    const sdrByCandidateId = new Map(sdrs.map((sdr) => [sdr.candidateId, sdr]));
    const rowById = new Map(profileRows.map((row) => [row.id, row]));

    const profiles = profileIds.flatMap((id) => {
      const row = rowById.get(id);
      if (!row) return [];

      const sdr = sdrByCandidateId.get(row.candidateId);

      return {
        title: row.title,
        refCode: createRefCode(row.id),
        candidateName: `${row.firstName} ${row.lastName}`,
        owner: sdr ? formatPerson(sdr) : null,
        link: tenantUrlForHost(
          tenant,
          `/candidates/${createCandidateId(row.candidateId)}/profiles/${createProfileId(row.id)}`,
          host,
        ),
      };
    });

    const needsAdmins =
      profileRows.length === 0 ||
      profileRows.some((row) => !sdrByCandidateId.has(row.candidateId));
    const admins = needsAdmins
      ? await withMembershipsRepo(orgId, (repo) => repo.listSuperAdmins())
      : [];

    const recipients = new Map<string, string>();
    for (const { email } of [...sdrs, ...admins]) {
      recipients.set(email.toLowerCase(), email);
    }

    if (recipients.size === 0) {
      console.error('A request came in but the agency has no one to email about it.');
      return;
    }

    const { subject, text } = buildRequestEmail({
      visitor,
      profiles,
      unavailableCount,
      sharePageTitle: sharePage?.title ?? null,
    });

    await sendEmail({
      to: [...recipients.values()],
      subject,
      text,
      replyTo: visitor.email,
    });
  } catch (error) {
    console.error('Failed to email about a request', error);
  }
};
