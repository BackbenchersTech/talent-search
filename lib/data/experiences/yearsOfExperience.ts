type ExperienceDates = {
  startDate: string;
  endDate: string | null;
};

const toMonthIndex = (date: string) => {
  const [year, month] = date.split('-').map(Number);

  return year * 12 + month - 1;
};

export const getYearsOfExperience = (experiences: ExperienceDates[]) => {
  const today = new Date();
  const currentMonth = today.getFullYear() * 12 + today.getMonth();
  const workedMonths = new Set<number>();

  for (const { startDate, endDate } of experiences) {
    const lastMonth = endDate ? toMonthIndex(endDate) : currentMonth;

    for (let month = toMonthIndex(startDate); month <= lastMonth; month++) {
      workedMonths.add(month);
    }
  }

  return Math.floor(workedMonths.size / 12);
};
