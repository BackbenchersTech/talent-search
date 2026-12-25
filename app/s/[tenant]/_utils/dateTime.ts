const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: 'numeric',
  hour12: true,
});

export const formatDateTime = (date: Date) =>
  `${dateFormat.format(date)}, ${timeFormat.format(date).toLowerCase()}`;
