# Sources of the real job ads

The ad texts themselves (`ad-01.txt` to `ad-10.txt`) and their answer keys (`fixtures/answer-keys/`) are **not committed**: git history is permanent and this repository may go public. This file is committed and holds no ad text.

Rules for the set: public postings only; each from a company other than the owner's employer (and none from Picnic); recruiter names, emails and phone numbers removed from the copied text. `ad-09` and `ad-10` are the holdout ads: the eval prints only totals for them until tuning is done.

| File | Company | Country | URL | Date copied | Holdout |
|---|---|---|---|---|---|
| ad-01.txt | Flexport | United States | https://job-boards.greenhouse.io/flexport/jobs/8348058 | 2026-11-14 | |
| ad-02.txt | Flexport | Germany | https://job-boards.greenhouse.io/flexport/jobs/8378967 | 2026-11-14 | |
| ad-03.txt | DSV | Germany | https://www.dsv.com/en/careers/job-search/joboffer/v2/product-manager-tradelane-inbound-europe-hamburg-131970-de_DE | 2026-11-14 | |
| ad-04.txt | Flexport | Singapore | https://job-boards.greenhouse.io/flexport/jobs/7981879 | 2026-11-14 | |
| ad-05.txt | Razorpay | India | https://job-boards.greenhouse.io/razorpaysoftwareprivatelimited/jobs/4736585005 | 2026-11-14 | |
| ad-06.txt | Flexport | China | https://job-boards.greenhouse.io/flexport/jobs/8040985 | 2026-11-14 | |
| ad-07.txt | DSV | Germany | https://www.dsv.com/en/careers/job-search/joboffer/v2/quality-assurance-specialist-ims-m-w-d-meerbusch-132746-de_DE | 2026-11-14 | |
| ad-08.txt | Charles | Germany | https://job-boards.eu.greenhouse.io/charles/jobs/4982651101 | 2026-11-14 | |
| ad-09.txt | Tradin Organic | United States (remote) | https://tradinorganic.recruitee.com/o/category-specialist-us-remote | 2026-11-14 | yes |
| ad-10.txt | 4flow | United States | https://careers.4flow.com/jobs/account-executive-software/16dd5454-b195-46c1-8242-5adb3e54337d | 2026-11-14 | yes |
| v2-01.txt | Celonis | Germany (Munich) | https://boards-api.greenhouse.io/v1/boards/celonis/jobs/8046316003?content=true | 2026-12-06 | |
| v2-02.txt | Bertelsmann (German text) | Germany | https://freehire.me/jobs/werkstudent-product-management-w-m-d-bertelsmann-jobs-gebozhr7 | 2026-12-06 | |
| v2-03.txt | Project A | Germany (Bielefeld) | https://boards-api.greenhouse.io/v1/boards/projectaservicesgmbhcokg/jobs/8964154002?content=true | 2026-12-06 | |
| v2-04.txt | Journeyman (German text) | Germany (Berlin) | https://berlinstartupjobs.com/internships/founders-associate-werkstudentin-m-w-d-journeyman/ | 2026-12-06 | |
| v2-05.txt | SumUp | Spain (Barcelona) | https://boards-api.greenhouse.io/v1/boards/sumup/jobs/8899634002?content=true | 2026-12-06 | |
| v2-06.txt | IONOS (German text) | Germany (Regensburg) | https://boards-api.greenhouse.io/v1/boards/ionos/jobs/5042324101?content=true | 2026-12-06 | |
| v2-07.txt | Databricks | Germany | https://www.mindtheproduct.com/jobs/listing/product-management-intern-2027-berlin-bbee3645a3b95072/ | 2026-12-06 | |
| v2-08.txt | Urban Ground | Germany (Berlin) | https://berlinstartupjobs.com/internships/gtm-builder-working-student-ai-x-proptech-urban-ground-gmbh/ | 2026-12-06 | |
| v2-09.txt | FORTEA (German text) | Germany | https://berlinstartupjobs.com/internships/founders-associate-praktikum-full-time-dtc-health-brand-m-w-d-fortea/ | 2026-12-06 | |

Known case (synthetic, committed): `fixtures/known-cases/barista-injection.txt`, a made-up ad written by Claude, source "synthetic sample" (see docs/DECISIONS.md).

How the v2 ads were fetched (CR-44 and CR-44b, 2026-12-06), always with a user agent that names this project, no browser faked and no block got round:
- Greenhouse's public board API (boards-api.greenhouse.io, `?content=true`): v2-01, v2-03, v2-05, v2-06. Only the ad's own text is kept (title, place, body). v2-03 is Project A's current founders associate ad; the one the round named (8008776002) is closed (the API answers 404).
- The pages of berlinstartupjobs.com (the ad's JSON-LD description): v2-04, v2-08, v2-09. In v2-04 a recruiting email address was removed and five names of colleagues were replaced by their job titles.
- freehire.me (v2-02) and mindtheproduct.com (v2-07): the page's JSON-LD description.
- Not usable, so replaced: stepstone.de (three links; the site closes the connection), jobs.sap.com (403, a browser check), cloover on personio (404), and the greenhouse page of Project A (the list of openings). The personio XML feed of cloover answered but held no ad that fits.
- Posted in the last 60 days (the source's own date): v2-01 20 Nov, v2-03 27 Nov, v2-05 1 Dec, v2-06 19 Nov. The two berlinstartupjobs ads give no date. ad-01, ad-05 and ad-08 are from 14 Nov (the first set).
- ad-01 and ad-05 (senior product manager roles) stay in the set as senior contrast cases (CR-44b); they do not count toward the junior bar.
