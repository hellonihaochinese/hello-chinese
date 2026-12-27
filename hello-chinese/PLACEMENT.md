# Spring Placement Days · 2027

The home page, enrollment overview, The Yard and level FAQ link to `/placement`. One form reserves one child for one session. Chinese placement is included and math is optional. The program team handles changes or cancellations by reply email. There is no capacity limit or waitlist in this version. Staff will explain the timing and method for sharing recommendations at check-in.

## Deployment

- Deploy both the Flask API and the React build. Deploy the API first if deploying separately. Keep the existing SPA rewrite for direct links to `/placement` and the frontend setting `VITE_API_URL` pointing to the same environment's API.
- Keep the API's `FRONTEND_URL` equal to the site origin. Use the existing `RESEND_API_KEY`, `GOOGLE_SERVICE_ACCOUNT_JSON` and `SHEET_ID`. The service account needs edit access. Keep credentials in the API service.
- On staging set `APP_ENV=staging`. Use a separate test workbook and set both `SHEET_ID` and `STAGING_TEST_SHEET_ID` to its ID. Use `STAGING_EMAIL_ENABLED=true` and enter the configured `STAGING_TEST_EMAIL` in the form. Both messages go only to this inbox. Missing or inconsistent staging settings block the save. Use sample names only.
- Each session closes at its start time in Washington, DC. The last entry disappears January 17 at 10 AM ET. To close earlier, set `PLACEMENT_ENABLED=false` on the API and rebuild the frontend with `VITE_PLACEMENT_ENABLED=false`. The default is enabled. The local `hc-preview` build never submits this form.

## Staging check

1. On the homepage select January 10 at 10 AM. Check the selected date and time on the next screen, then use Change to try a different session.
2. Submit a new family with math selected. Check both messages in the test inbox. In the spreadsheet, filter **Spring Placement 2027** by **Date** and **Session (ET)**. This tab is created on the first save. The last three columns are for check-in and placement decisions.
3. Submit the same email, child name and session again. Expect a duplicate message and no extra row or emails. Register another child, choose Returning Family without math and verify that school and math grade are blank.
4. An email error after a successful save leaves the booking in place. Check the API log and follow up from the roster. Repeating a booking does not resend email. Keep the first 17 columns and the generated named ranges intact. For changes and cancellations, record a staff note on the row or in a column after the staff columns. Removing a row does not remove the duplicate marker.

## Local checks

From `api` with dependencies installed, run `python -m unittest discover -s tests`. Placement tests mock Sheets and Resend. From `react-with-flask` run `node tests/placement-fields.mjs`, `node tests/placement-schedule.mjs`, `node tests/smoke-site.mjs`, `node tests/smoke-pricing.mjs` and `npm run build`.
