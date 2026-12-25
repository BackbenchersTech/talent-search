interface ReviewSummaryProps {
  shortlisted: number;
  passed: number;
  notReviewed: number;
}

export const ReviewSummary = ({
  shortlisted,
  passed,
  notReviewed,
}: ReviewSummaryProps) => (
  <dl className='grid grid-cols-3 gap-2 text-center'>
    {[
      { label: 'Shortlisted', count: shortlisted },
      { label: 'Passed', count: passed },
      { label: 'Not reviewed', count: notReviewed },
    ].map(({ label, count }) => (
      <div key={label} className='flex flex-col-reverse rounded-md border p-3'>
        <dt className='text-sm text-gray-500'>{label}</dt>
        <dd className='text-2xl font-semibold'>{count}</dd>
      </div>
    ))}
  </dl>
);
