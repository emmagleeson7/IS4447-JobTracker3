function localDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function calculateStreak(applications: { dateApplied: string }[]): number {
  if (applications.length === 0) return 0;

  const uniqueDates = [...new Set(applications.map((a) => a.dateApplied))].sort().reverse();

  const now = new Date();
  const todayStr = localDate(now);

  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yesterdayStr = localDate(yest);

  // streak only counts if the most recent application was today or yesterday
  const startDate = uniqueDates[0];
  if (startDate !== todayStr && startDate !== yesterdayStr) return 0;

  let streak = 0;
  let expected = startDate;

  for (const date of uniqueDates) {
    if (date === expected) {
      streak++;
      const d = new Date(expected + 'T12:00:00');
      d.setDate(d.getDate() - 1);
      expected = localDate(d);
    } else {
      break;
    }
  }

  return streak;
}
