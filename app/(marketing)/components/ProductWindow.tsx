import { ProfileCard } from '@/app/s/[tenant]/_components/profiles/ProfileCard';
import { ProfileGrid } from '@/app/s/[tenant]/_components/profiles/ProfileGrid';
import { SAMPLE_PROFILES } from '@/lib/constants/sampleProfiles';

export const ProductWindow = () => {
  return (
    <section id='demo' className='mx-auto mt-16 max-w-7xl scroll-mt-24'>
      <div className='rounded-2xl bg-white p-6 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.18)] ring-1 ring-gray-200 sm:p-8'>
        <p className='text-2xl font-semibold'>Explore candidates</p>

        <div className='mt-6'>
          <ProfileGrid>
            {SAMPLE_PROFILES.map((profile) => (
              <ProfileCard key={profile.id} profileWithCandidate={profile} href='#demo' />
            ))}
          </ProfileGrid>
        </div>
      </div>
    </section>
  );
};
