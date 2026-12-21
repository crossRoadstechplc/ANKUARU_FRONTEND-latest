/**
 * The festive season: 15 December to 10 January, which covers Christmas on
 * 25 December and Ethiopian Christmas (Genna) on 7 January. The logo's hat and
 * the hero's snow show only then, so nothing has to be switched off by hand.
 */
export function isFestiveSeason(now = new Date()): boolean {
  const month = now.getMonth();
  const day = now.getDate();
  return (month === 11 && day >= 15) || (month === 0 && day <= 10);
}
