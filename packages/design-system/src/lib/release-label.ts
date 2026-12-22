const DAY = 86_400_000;

export const NO_RELEASE_DATE = "Termin nieogłoszony";

export const daysUntilLabel = (releaseDate: number | null) => {
  if (!releaseDate) return NO_RELEASE_DATE;
  const remaining = releaseDate - Date.now();
  if (remaining <= 0) return "dostępna";
  const days = Math.floor(remaining / DAY);
  return days > 0 ? `za ${days} d` : "w ciągu doby";
};
