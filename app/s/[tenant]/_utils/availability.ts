const toDateValue = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

// UTC, so the server and the browser agree on which dates have passed
const getUtcToday = () => new Date().toISOString().slice(0, 10);

export const formatAvailability = (availableFrom: string, { short = false } = {}) => {
  const today = getUtcToday();
  if (availableFrom <= today) return 'Available now';

  const [year, month, day] = availableFrom.split('-').map(Number);
  const date = new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: availableFrom.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  });

  return short ? `Available ${date}` : `Available from ${date}`;
};

const getNow = () => {
  const localToday = toDateValue(new Date());
  const utcToday = getUtcToday();

  // east of UTC the local date can be ahead, which would show as a future date
  return localToday < utcToday ? localToday : utcToday;
};

const getInTwoWeeks = () => {
  const date = new Date();
  date.setDate(date.getDate() + 14);

  return toDateValue(date);
};

const getInOneMonth = () => {
  const date = new Date();
  const day = date.getDate();
  date.setMonth(date.getMonth() + 1);
  // setMonth overflows when the next month is shorter (Jan 31 -> Mar 3),
  // so fall back to the last day of the intended month
  if (date.getDate() !== day) date.setDate(0);

  return toDateValue(date);
};

export const AVAILABILITY_PICKS = [
  { label: 'Now', getDate: getNow },
  { label: 'In 2 weeks', getDate: getInTwoWeeks },
  { label: 'In 1 month', getDate: getInOneMonth },
];
