// Private author diagnostics for explicit sharing attempts only. A complete
// observation replaces that paper’s list. Transport failures never imply success.
const day = 86_400_000;
const reasons = {
  markup: 'Close any unfinished HTML comment, code tag or fenced block before the sharing line.',
  syntax: 'Copy the sharing line from this page and put it on its own at the end of the GitHub comment.',
  position: 'Move the sharing line below all edits and leave it as the last line on GitHub.',
  duplicate: 'Use just one sharing line, on its own at the end of the GitHub comment.',
  ai: 'Copy the exact AI sharing line, with AI last and a blank line above it. For human review use the ordinary sharing line instead.',
  length: 'Shorten the comment to 20,000 characters or fewer, including formatting. Check the heading separately.',
  heading: 'Shorten the heading to 120 characters or fewer.',
  body: 'Add some text before the sharing line. Remove invisible or unsupported control characters.',
  parent: 'The opening comment needs to be shared and approved here first. A later check can pick up your reply automatically.',
  destination: 'Replies follow their thread. Remove ORIGINS-001 from the sharing line in this paper-only thread.',
  unsupported: 'This paper has no matching Origins page. Use the paper sharing line without ORIGINS-001.',
  changed: 'The destination changed. Restore the original sharing line or start a new GitHub comment for the other destination.',
  thread: 'The thread has reached its response limit. Start a new GitHub comment with a sharing line.',
  waiting: 'You have several replies awaiting review in this thread. Leave the sharing line in place while they are reviewed.',
  busy: 'The submission limit was reached. Leave the sharing line in place and a later check will try again.',
  expired: 'This version already had a second review window. Update the comment or offer a new contribution.',
  considered: 'This version was already considered. Revise the text on GitHub to offer an updated version.',
  closed: 'This comment was withdrawn here or its thread was removed. Offer a new contribution in a new GitHub comment.',
  review: 'Review is paused. Leave the sharing line in place and a later check will try again.',
} as const;
export type OfferIssue = keyof typeof reasons;
const source = /^https:\/\/github\.com\/[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,99}\/discussions\/[1-9]\d*#discussioncomment-[1-9]\d*$/;

export function issueSchema(sql: SqlStorage) {
  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_offer_issues (
    paper TEXT NOT NULL, url TEXT NOT NULL, author INTEGER NOT NULL, code TEXT NOT NULL,
    seen INTEGER NOT NULL, PRIMARY KEY(paper,url)
  )`);
}
export function expireOfferIssues(sql:SqlStorage, now:number) {
  sql.exec('DELETE FROM discussion_offer_issues WHERE seen<=?',now-day);
}
export function beginIssueCheck(sql:SqlStorage, paper:string) {
  sql.exec('DELETE FROM discussion_offer_issues WHERE paper=?',paper);
}
export function recordIssue(sql:SqlStorage, paper:string, author:number, url:string, code:OfferIssue, now:number) {
  if (!Number.isSafeInteger(author) || author<=0 || !source.test(url)) return;
  sql.exec('INSERT INTO discussion_offer_issues(paper,url,author,code,seen) VALUES(?,?,?,?,?)',paper,url,author,code,now);
}
// The room passes only the signed-in account's numeric ID, never a request field.
export function offerIssues(sql:SqlStorage, author:number, paper:string, now:number):{url:string;reason:string}[] {
  if (!Number.isSafeInteger(author) || author<=0) return [];
  issueSchema(sql);
  expireOfferIssues(sql,now);
  return sql.exec<{url:string;code:OfferIssue}>(
    'SELECT url,code FROM discussion_offer_issues WHERE author=? AND paper=? ORDER BY url',author,paper,
  ).toArray().filter(r=>source.test(r.url) && Object.hasOwn(reasons,r.code))
    .map(r=>({url:r.url,reason:reasons[r.code]}));
}
