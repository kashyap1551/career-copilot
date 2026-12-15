# CR-92 report (2026-12-14): room for longer answers. No paid call. Not merged.

Branch cr-90-interview-prep. Interview prep stays off.

## What changed

- The output limit is 6,000 tokens (was 3,500).
- The price table did not need a change: it is per million tokens.
- There was no cost cap per request in the app. There is one now: one call may cost at most $0.10, counted before anything is sent (`INTERVIEW_MAX_USD` changes it). The largest request the server takes stays under it.
- The daily cap is still 40. A request over the cost cap does not use a place in it.
- A cut-off answer now fails at once: the sentence "The answer was too long and was cut off, so no question is shown. You can try again.", a log line, and no question, even when the text reads as whole. It is not asked again.
- Two new sentences are DRAFT: I21 and I22 (docs/interview/WORDS-TO-APPROVE.md).

## What was wrong before

Through OpenRouter, a cut-off answer with no text read as "the AI service could not be reached", with 0 tokens in the log. With half a text it was asked a second time and paid twice.

## Checks

- Tests first (tests/interview/limit.test.ts), for both services. One old test's 3,500 is now 6,000, as the round asks.
- Ten rules broken on purpose, one at a time: each turned a test red.
- `npm run verify` green (4,933 tests, 2 skipped). Browser tests green: `e2e` 12, 258 and 273 (87 skipped by design), `e2e:market` 28, `e2e:ats` 12, `e2e:interview` 20.

## Still open

- The check, the gap plan and the skill names still treat a cut-off answer the old way.
- Not measured: how long a 6,000-token answer takes. The request has 120 seconds.
- A second call happens when the first answer has the wrong shape, so one request can cost up to two calls.
- The privacy line PI1 (not on the page yet) says the server asks once more after a wrong form; a cut-off answer is not asked again.
- With the higher limit, the Phase B command could now stop before its third pair at its $0.15 cap.
