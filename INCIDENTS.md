# Incidents

Found with AI assistance (see TRANSCRIPT.md): each report was traced through the code, then reproduced with a test that failed before the fix.

## 1. Late-night leads missing from the summary
**Found:** read `digestWindow`; the start and end of the day were built differently.
**Cause:** the start had no `+05:30`. The README said Lambda in Mumbai runs on IST, but Lambda's default time zone is UTC, so the window began at 05:30 IST.
**Fix:** state the offset on the start time and correct the README. The test sets `TZ=UTC`, so it also fails on an IST laptop.

## 2. "Leads today" drops to zero
**Found:** the counter was a variable in the API process.
**Cause:** Lambda runs several copies and shuts idle ones down. Each had its own count, and a new one started at zero. A laptop has one long-lived process.
**Fix:** count today's leads (IST day) in the database.

## 3. Slow lead list
**Found:** the list handler queried inside a loop.
**Cause:** one query per lead for the note count and one per owned lead for the owner name: roughly 670 round trips at 10 ms each, about 7 s for 400 leads.
**Fix:** one query for the list, plus an index on `notes.lead_id`.

## 4. Manager sees another team's leads
**Found:** `leadScope` contradicted the rules in its own comment.
**Cause:** managers got the same unrestricted filter as admins. Opening a lead and adding a note by id also skipped the scope, for every role.
**Fix:** filter managers by team and apply the same scope to the detail and note routes (404 if not visible).

## 5. Notes empty after migration
**Found:** read migration 003.
**Cause:** `WHERE content IS NOT NULL` matched no rows, because the column had just been added. `body` was never copied.
**Fix:** new migration 005 copies `body` where `content` is null. 003 is not edited since it already ran. The seed script now fills `content` too.

## 6. Duplicate leads and emails
**Found:** `submission_id` was sent and stored but never checked.
**Cause:** each tap inserted a lead and sent an email.
**Fix:** migration 006 adds a unique index (clearing the id on existing repeats so it can be created, without deleting leads). The insert skips conflicts, and only a new lead gets an email. The Send button is disabled while sending. A mail failure is now logged instead of failing the request, because a retry would be treated as a duplicate.

**Limits:** a failed email is not retried. Duplicates already in the list are left for the team to review.

## Seen but not changed (outside the six reports)
- `x-user-id` is trusted as sent, so anyone can act as any user. Real authentication is needed.
- `POST /api/internal/digest` has no authentication and returns every lead's name and email. This is the most urgent follow-up.
- The summary sent to the sales head includes Accounts leads; worth confirming that is intended.
