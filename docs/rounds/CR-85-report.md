# CR-85 report (2026-12-09): the sentence about how it was built is out of the case study. No network, no AI call. Pushed, not merged.

Branch `cr-85-case-study`, cut from `cr-84-approvals` (CR-84 is pushed, not merged). GitHub: left to the reviewer. The case study stays in `private/`, not committed; this report is the only committed file.

- **Removed:** the one paragraph under "What I built" that said an AI coding assistant wrote most of the code and another AI reviewed it, and that he set the direction and approved every sentence. Nothing replaces it. 35 words.
- **Words from "The problem" on:** 851 before, 816 after.
- **Not quoted here, on purpose:** the round asks to quote the removed sentence, but the project rule says a report never quotes a document from `private/`. The paragraph is word for word in `private/CR-85-removed.md` (not committed).
- **Nothing else changed:** the limits are all still there (no outside tester, the failed token bar, the 83.3% always-"Long shot" caveat, the cost line).
- **Check for the owner:** two other places still hint at the process without saying AI wrote code: "the build's report" and "The reviewer ruled it" in the second decision. I left them as the round said "no other change". Tell me if they should go too.
- Only a document under private/ changed, so no test or build was needed; the last `npm run verify` (on CR-84, 4,613 tests) was green.
