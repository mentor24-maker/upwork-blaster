# Phoebe's read-only key

Phoebe (Dane's assistant app) reads what is waiting on Dane in Upwork Blaster
through **one route**, opened by **a key of her own** instead of Dane's
sign-in. This is what Phoebe's side (CAS-203, "Connect Phoebe to the Upwork
Blaster app on the Mini") is built against. Ticket: UB-31.

## The key

- Dane makes up one long random string (at least 24 characters; shorter
  counts as "not set up") and enters it on the Doppler dashboard **twice**,
  with the same name and value:
  - project `upwork-blaster`, config `dev`: `UPWORK_BLASTER_READ_KEY`
  - project `phoebe`: `UPWORK_BLASTER_READ_KEY`
- Phoebe sends it in a header, never in the address:

  ```
  Authorization: Bearer <the key>
  ```

- Changing the key in both places and restarting the app retires the old
  one. Removing it from `upwork-blaster` shuts the route.
- The key is never written to a log, the Activity page or the export.

## The route

```
GET http://mac-mini.local:4280/api/phoebe/summary
```

| Request | Answer |
| --- | --- |
| GET with the right key | `200`, the JSON below |
| No key, a wrong key, or no key set up in the app | `401`, empty body |
| Any method but GET (HEAD, POST, ...) | `401` (or Dane's sign-in, which still does not open it without the key) |
| The app has no real database yet | `503`, empty body |

The key opens **this one GET and nothing else**: every other page and route
still needs Dane's sign-in. The route only reads: it opens the database
read-only and writes nothing, not even an Activity line.

It always reads **Dane's real data**, even while the app is in Demo mode.

## The answer

```json
{
  "app": "Upwork Blaster",
  "generatedAt": "2026-12-11T18:00:00.000Z",
  "waitingForDecision": [
    { "id": "job-12", "title": "Sales dashboard in Next.js", "date": "2026-12-10T16:02:11.123Z",
      "path": "/inbox#job-12", "decision": null, "rank": 1, "score": 82 }
  ],
  "waitingForApproval": [
    { "id": "proposal-5", "title": "Booking app rebuild", "date": "2026-12-09T21:40:00.000Z",
      "path": "/proposals/5/review", "approval": "none" }
  ],
  "sent": [
    { "id": "proposal-3", "title": "Reporting tool", "date": "2026-12-01T17:15:00.000Z",
      "path": "/pipeline#job-3", "status": "replied" }
  ],
  "nextActions": [
    { "id": "proposal-3", "title": "Reporting tool", "date": "2026-12-08T15:00:00.000Z",
      "path": "/pipeline#job-3", "nextAction": "Call Tuesday 10am", "due": null, "status": "replied" }
  ]
}
```

Every item has:

- `id`: stable. `job-<n>` for a job, `proposal-<n>` for a proposal. The same
  proposal can appear in both `sent` and `nextActions` with the same id.
- `title`: the job's title, as Dane saved it.
- `date`: when it happened, as the database keeps it (UTC, ISO 8601). Show it
  in Mountain time.
- `path`: its page in the app; put `http://mac-mini.local:4280` in front.

The four lists:

- **`waitingForDecision`**: saved jobs with no Pursue or Pass in force,
  best-ranked first. `decision` is `null` (not decided) or `"revisit"`
  (Dane marked it "Revisit later"). `rank` and `score` are `null` when the
  job is not scored. Jobs a hard exclusion set aside are left out. `date` is
  when the job was saved.
- **`waitingForApproval`**: drafted proposals on jobs Dane is pursuing, not
  approved as they stand now, and not marked sent. `approval` is `"none"`
  (never approved), `"cancelled"` (approved, then changed) or `"on-hold"`
  (approved, but a flag opened since). Newest first; `date` is the last
  edit, or when it was drafted.
- **`sent`**: every proposal Dane marked "I sent it", newest first. `date`
  is when he first marked it; `status` is its Pipeline column: `sent`,
  `replied`, `interviewing`, `won` or `lost`.
- **`nextActions`**: every Pipeline job with a next action set, newest first.
  `nextAction` is Dane's own words. `date` is when he last set it. `due` is
  always `null` for now: **the app keeps no due date yet** (a next action is
  free text like "Call Tuesday 10am"). A real due-date field would be its own
  ticket.

## Try it

```bash
# answers 401: no key
curl -i http://mac-mini.local:4280/api/phoebe/summary

# answers 200 with the four lists (run where Doppler has the key)
doppler run -p upwork-blaster -c dev -- sh -c \
  'curl -s -H "Authorization: Bearer $UPWORK_BLASTER_READ_KEY" http://mac-mini.local:4280/api/phoebe/summary'
```

The code: `lib/readKey.ts` (the key), `lib/gate.ts` (what it opens),
`lib/phoebeSummary.ts` (the lists), `app/api/phoebe/summary/route.ts`.
Tests: `test/phoebe_summary.test.mjs`.
