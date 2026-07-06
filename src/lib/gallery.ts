// Pure decision used by the Screenshots gallery filter (and unit-tested).
export function shouldShow(itemCategory: string, active: string): boolean {
  return active === 'all' || itemCategory === active;
}
