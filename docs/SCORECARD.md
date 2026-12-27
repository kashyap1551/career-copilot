# Scorecard: the new version (night of 27 December 2026)

Measured on the production build (port 3100) with the live switches, the AI off and every AI answer written by hand. "Before" is branch `cr-127-hero` (05ace3f); "after" is branch `overnight-1227`. An AI did every walk and every rating: none of this is a user test. Speed comes from one computer, not from real visitors; the limits are Google's limits for "good".

| What | Bar | Before | After |
|---|---|---|---|
| Problems that are big or stop a person (3 and 4) | 0 | 23 (4 stop a person, 19 big) || **4 of weight 3 open** (none of weight 4): four status questions that need your decision or a real run (docs/rounds/CR-135.md) |
| Accessibility scan (axe), every page and state, light and dark, phone and computer | 0 findings | 0 findings in 44 scans || 0 findings in 44 scans |
| By hand, WCAG 2.2 AA: keyboard alone | all yes | yes (16 pages walked by Tab, computer and phone) || yes (16 pages, computer and phone) |
| By hand: focus always visible and never hidden | all yes | yes (no stop without a ring, none hidden) || yes |
| By hand: reading order = order on screen | all yes | yes: the only upward jumps are the way back to the top and from one column to the next || yes: the only upward jumps are the way back to the top and from one column to the next |
| By hand: text at 200% | all yes | no: on a phone the theme switch sticks out by up to 22px on 6 pages || yes (nothing sticks out; the second walk's large-text faults repaired) |
| By hand: buttons at least 24 px (44 px for the main ones on a phone) | all yes | yes (8 pages on a phone) || yes (8 pages on a phone) |
| By hand: less motion when asked | all yes | yes (nothing keeps moving on 8 pages) || yes |
| Widths 320, 390, 768, 1280, 1920 | nothing sticks out, nothing overlaps, no large empty hole | yes (nothing sticks out or overlaps) || yes |
| Slow phone: largest content visible (middle of 5) | at most 2.5 s | 1.3 to 1.4 s (6 pages) || 1.3 to 1.4 s (6 pages) |
| Slow phone: layout jumps | at most 0.1 | at most 0.011 || at most 0.011 |
| Slow phone: slowest reaction to a press | at most 200 ms | at most 96 ms || at most 88 ms |
| Errors or warnings in the browser's console on any walk | 0 | 2 kinds: the refused send that asks for the code (401) and the made-up address (404) || only the two expected: advice asked with the AI off (503), the made-up address (404) |
| States with a clear sentence and a next step (empty, loading, slow, failed, offline, too much, not found) | all, each with a picture | no: offline file, reload, half an answer, full storage (F56 to F59) || the four missing ones repaired, each with a test (offline file, reload, half an answer, full storage) |
| Security basics: content policy, no framing, no sniffing, referrer, limits, no key in the browser's files, strangers' text never shown as HTML | all yes, each with a test | no: none of the four headers. Limits (length, daily cap, access code; none per visitor), no key in the files, no stranger's HTML: yes || yes, each with a test; limits are on length, a daily cap and the access code, not per visitor |
| Sharing basics: title and description of every page, picture for a shared link, icon, useful 404 | all yes | no: the CV file check page had no description; the rest yes || yes |
| What the privacy page says = what really leaves the device (network watched) | the same | the same (only the three own /api requests) || the same (only the three own /api requests) |
| Statements on the site and in the README without a source | 0 | not counted before; checked in part 8 || 0 (every number in the README traced to the project's records) |
