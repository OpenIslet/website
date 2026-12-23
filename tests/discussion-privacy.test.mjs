import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const notice = readFileSync(new URL('../src/pages/contact.astro', import.meta.url), 'utf8')
  .split('Your profile and drafts</strong>')[1].split('</li>')[0];
const dialog = readFileSync(new URL('../src/components/research/Discussion.astro', import.meta.url), 'utf8');

test('The discussion bar has a signed-in shortcut beside the handle and keeps sign-out in the profile', () => {
  const bar = dialog.split('id="rd-nav"')[1].split('id="rd-status"')[0];
  assert.match(bar, /id="rd-account" hidden><\/button>\s*<button[^>]*id="rd-quick-signout" hidden>Sign out<\/button>/);
  assert.match(dialog.split('id="rd-profile"')[1], /id="rd-signout">Sign out<\/button>/);
});

test('The notice agrees with sign-out in this tab and explains other tabs and expired sessions', () => {
  assert.match(dialog, /Signing out clears discussion and candidate drafts in this tab/);
  assert.match(notice, /Signing out in this tab clears your discussion and proposal drafts here/);
  assert.match(notice, /Drafts can remain if your session expires or you sign out in another tab/);
  assert.doesNotMatch(notice, /local draft even after you sign out/);
});

test('The ORCID notice distinguishes the 24-hour import deadline from website review', () => {
  assert.match(notice, /To verify your iD, we need to import your post within 24 hours of posting/);
  assert.match(notice, /Website review can happen later/);
});
