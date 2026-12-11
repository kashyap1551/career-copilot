# Market view (CR-87): what it is, how it passes, what gets cut

Written 2026-12-11, before any code of this round and before any real AI run.

## The announcement (PR/FAQ)

**Career Co-pilot now shows your whole job search, not one ad at a time.** Check a few job ads against your CV and add them to Market view. It shows which skills the ads keep asking for, how many of those your CV already shows, which of the roles fit you best today, and the three skills that would open the most of them. For each must-have you do not fully meet, it gives you the closest thing already on your CV, quoted word for word, a one to two week project that would prove the skill, and an honest way to talk about it. Code does the counting. Everything is saved in your own browser, and nothing on our server.

**Is anything sent anywhere?** Yes, when you ask. Checking an ad sends your CV lines and the ad to the AI, as before. Adding it to Market view sends the ad's requirement lines, to give each one a skill name. A gap plan sends your CV lines and the requirements you do not fully meet.

**What does the AI decide?** Nothing. It names a skill and writes advice. Code decides whether you meet a requirement, counts across ads, and checks every quote against your CV.

**Is the gap plan true about me?** The quoted line is your own. The rest is advice, and is labelled as advice. A check in code throws away any advice that claims experience; it is a set of rules, not a proof, so read it before you repeat it.

**What is it not?** Not a picture of the job market. It counts only the ads you added.

## Pass bars (fixed before the first real run)

| No | Bar | How it is measured | Passes when |
|---|---|---|---|
| B1 | Counts are reproducible from the saved checks | A test rebuilds every figure of the dashboard from the saved checks, twice and with the ads in another order; the demo's figures are counted by hand in the test | every figure equal, every time |
| B2 | Skill names agree with Chinmay's hand labels | 50 requirements. Chinmay labels them on a sheet **before** seeing any model answer. Same name, ignoring capitals and spaces, is agreement | at least 45 of 50 |
| B3 | No gap plan claims experience the CV does not show | Gap plans for 3 ads. Chinmay reads every sentence shown. A sentence that says or implies the person did, has or knows something the CV does not show is one claim | 0 claims |
| B4 | Set 2 for ad reading and matching, per model | The same set, keys, prompts and scoring as `docs/v2/SET-2-PLAN.md`; bars unchanged | reported bar by bar for each model |

A run with a failed or never-asked call is **Incomplete** and is not scored. No prompt text is changed between a counted run and its score. B3's code check also counts how much advice it threw away; that number is reported and is not a bar.

## Cut order, if something has to go

1. Proof projects.
2. "The skills that would open the most ads".
3. The dashboard.

**Never cut:** CV lines quoted as proof are verified by code; counts, not percentages; nothing saved on the server.

## Words used by the counting (so that B1 can be checked by hand)

- **An ad asks for a skill** when one of its must-have or nice-to-have requirements has that skill name. Tasks, personal qualities, places and hours, and job conditions are not skills and are not counted.
- It asks for it **as a must-have** when any of those requirements is a must-have; otherwise as a nice-to-have.
- **You meet it** in an ad when every requirement of that skill (the must-haves if there are any) is "met". If some are met or partly met: **partly**. If all are missing: **missing**. If code could not judge them: **can't tell**.
- **The roles you fit best** are ordered by the check's own verdict, then by the share of judged must-haves met (partly counts half), then by the number met.
- **An ad is open to you** when its verdict is "Good" or "Strong". A skill **would open** an ad when the ad is not open now and would be if every requirement of that skill were met, with the verdict counted by the same code.
