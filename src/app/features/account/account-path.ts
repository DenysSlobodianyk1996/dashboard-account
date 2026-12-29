/** Whether this path is the page of an account, and not that of a form for its policies. */
export function isAccountPage(path: string): boolean {
  return /^\/accounts\/[^/]+$/.test(path);
}
