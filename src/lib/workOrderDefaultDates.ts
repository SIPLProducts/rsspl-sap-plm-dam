/** Today's local date as YYYY-MM-DD. */
export const todayLocalIso = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

/** Fill blank Basic Start/Finish dates with today on Create; existing values are kept. */
export const withDefaultWorkOrderDates = <T extends { StartDate: string; EndDate: string }>(form: T, now = new Date()): T => {
  const today = todayLocalIso(now);
  return { ...form, StartDate: form.StartDate || today, EndDate: form.EndDate || today };
};
