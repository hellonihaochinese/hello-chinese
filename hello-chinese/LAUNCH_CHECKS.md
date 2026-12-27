# Hello Chinese launch checks

## Search and link previews

Build each environment separately. Set `VITE_API_URL` to its own backend and `VITE_SITE_URL` to its public HTTPS origin. Use `https://hello-chinese-staging-frontend.onrender.com` for staging and `https://hellochinese.info` for the main domain. Only the main domain and its www alias can generate indexable pages. A staging backend or staging Render URL keeps the build out of search. Keep credentials out of Vite variables.

From `react-with-flask`, run `npm run build` and `node tests/page-heads.mjs dist https://hellochinese.info` for the main site. Substitute the staging origin for a staging build. The test checks the original HTML before JavaScript runs. Initial titles and descriptions are English. Changing language updates the browser metadata in place. Use the new paths ending in `/online-classes` and `/in-person-classes` when sharing. Existing fragment bookmarks still open the right class in the browser.

- Serve individual route directories before any SPA fallback. The frontend Dockerfile uses the generated `dist/serve.json` for lowercase enrollment links. An unconditional rewrite to the root index would give every shared link the homepage preview.
- After deployment open the page source for `/why-hello-chinese` and a campus page. Check the title, description, canonical URL and absolute preview image URL. Verify `/assets/hello-chinese-share.jpg` loads without authentication. Send only public links to test chats in WeChat, Messages and Facebook when authorized. Check the crop and any cached previews in each client.
- Staging and application steps should show `noindex`. Check the live `/sitemap.xml` for public pages only. After domain cutover, inspect a page and submit the sitemap in Google Search Console.

## Enrollment and notifications

Deploy the Flask API before the frontend from the same revision. From `api` run `python -m unittest discover -s tests` with the project dependencies installed. From `react-with-flask` run `node tests/smoke-pricing.mjs`, `node tests/smoke-site.mjs`, and `node tests/season-boundaries.mjs`.

Use fictional students and a dedicated test spreadsheet for an authorized staging check. Keep `APP_ENV=staging`, set `FRONTEND_URL` to the staging origin, and ensure `SHEET_ID` and `STAGING_TEST_SHEET_ID` both point to that test workbook. Staging mail requires `STAGING_EMAIL_ENABLED=true` and the approved `STAGING_TEST_EMAIL` address. The staging server restricts delivery to that inbox. The Sheets service account needs edit access including creation of tabs and named ranges.

- Test ten Step-In Chinese classes for one student at $360. For two children taking twelve Sundays of Chinese, tutoring and math, check $1,080 each, a $30 sibling discount and a $2,130 household total. Before term starts the three installments are $710 each, due Jan 24, Mar 7 and Apr 11. These are tuition schedules. The form does not process a charge.
- Compare the confirmation and the two tabs. Expect one Sunday Enrollment row per child, the same household total on each, and one Spring 2027 Event RSVP row per submission. Count the household total only once. Verify the event is excluded from tuition. Check delivery in the approved inbox and the mail service logs.
- A sheet error prevents confirmation. Retry an unchanged draft in the same tab. Each saved submission has a matching named range for retry detection. Keep these markers. A saved application with a failed email still needs staff follow-up. Check the workbook before sending another confirmation. A separate new draft is a new application.

## Washington time

Placement slots close at each start time. The last slot closes Jan 17, 2027 at 10 AM ET. The Lunar New Year RSVP closes at the start of Feb 8 ET. Spring Sunday enrollment closes at the start of May 24 ET. Check old links and pages left open across a cutoff. Online classes and other campuses stay available. For a new term, update the front and back calendars, tuition rules, deadlines, site copy and tests together before opening registration.
