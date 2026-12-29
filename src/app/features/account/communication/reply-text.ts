const REPLY_LIMIT = 1_000;
/** From this length on, the form says how many characters are left. */
const COUNTED_FROM = 900;

/** What is wrong with the text of a reply. The spaces around it do not count, and are not sent. */
export function replyProblem(text: string): string | undefined {
  const { length } = text.trim();
  if (length === 0) return 'Enter your reply.';
  if (length > REPLY_LIMIT) return 'Use at most 1,000 characters.';
  return undefined;
}

/** Such as "100 characters left", once the text is nearly as long as it can be. */
export function charactersLeft(text: string): string | undefined {
  const { length } = text.trim();
  if (length < COUNTED_FROM || length > REPLY_LIMIT) return undefined;
  const left = REPLY_LIMIT - length;
  return `${left} ${left === 1 ? 'character' : 'characters'} left`;
}
