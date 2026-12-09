# Next rounds, in order

1. `docs/rounds/CR-71.md`. Skip it if `docs/rounds/CR-71-report.md` exists.
2. `docs/rounds/CR-72.md`. Skip it if `docs/rounds/CR-72-report.md` exists.
3. `docs/rounds/CR-73.md`. Skip it if `docs/rounds/CR-73-report.md` exists.
4. `docs/rounds/CR-74.md`. Skip it if `docs/rounds/CR-74-report.md` exists.
5. `docs/rounds/CR-75.md`. Skip it if `docs/rounds/CR-75-report.md` exists.
6. `docs/rounds/CR-76.md`. Skip it if `docs/rounds/CR-76-report.md` exists.
7. `docs/rounds/CR-77.md`. Skip it if `docs/rounds/CR-77-report.md` exists.
8. `docs/rounds/CR-78.md`. Skip it if `docs/rounds/CR-78-report.md` exists.
9. `docs/rounds/CR-79.md`. Skip it if `docs/rounds/CR-79-report.md` exists.
10. `docs/rounds/CR-80.md`. Skip it if `docs/rounds/CR-80-report.md` exists.
11. `docs/rounds/CR-81.md`. Skip it if `docs/rounds/CR-81-report.md` exists.
12. `docs/rounds/CR-82.md`. Skip it if `docs/rounds/CR-82-report.md` exists.
13. `docs/rounds/CR-83.md`. Skip it if `docs/rounds/CR-83-report.md` exists.
14. `docs/rounds/CR-84.md`. Skip it if `docs/rounds/CR-84-report.md` exists.
15. `docs/rounds/CR-85.md`. Skip it if `docs/rounds/CR-85-report.md` exists.

**From now on, do not wait for GitHub's checks and do not poll GitHub's API.** It is rate-limited and shared by every builder on this network. Push and go straight on to the next round. Write "GitHub: left to the reviewer" in the report. The reviewer watches the checks and sends a fix round if one fails.

Do the first one that is not done yet. **When all are done, do not stop yet:** run `sleep 600`, then read this file again, up to 12 times (two hours). The reviewer adds rounds here while you work. Stop only if nothing new has appeared after the 12th look.
