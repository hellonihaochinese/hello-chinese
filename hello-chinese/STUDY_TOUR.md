# Summer 2027 China Study Tour

The bilingual homepage button under Beijing & Shandong opens `/study-tour-interest`. One adult contact submits a family’s estimated numbers and an optional question. This form collects interest only. It never processes payment, enrolls children or reserves places.

## Deploy to staging

1. Deploy the Flask API and then the React build from the same revision. Keep the frontend SPA rewrite to index.html so that a shared link or a page refresh works. Set `VITE_API_URL` on the frontend to the staging API origin and `FRONTEND_URL` on the API to the staging site origin. The two services use the same path, with GET on the website and POST on the API.
2. Reuse the API service’s existing `GOOGLE_SERVICE_ACCOUNT_JSON`, `SHEET_ID` and `RESEND_API_KEY`. Google Sheets must allow the service account to edit the workbook and create a tab and named ranges. Keep all credentials on the server.
3. Use `APP_ENV=staging`, `STAGING_EMAIL_ENABLED=true` and a dedicated test workbook. Set both `SHEET_ID` and `STAGING_TEST_SHEET_ID` to that workbook’s ID. Enter only the configured `STAGING_TEST_EMAIL` as the contact address on staging. Both the receipt and team notification go to that test inbox. A mismatch blocks both storage and email. The offline hc-preview build never submits.
4. Use sample data. On the homepage select **I’m Interested** in the China Study Tour section. Check name, email, adult and child counts, and an optional question in the new **China Study Tour 2027** tab. Verify two emails and send the form again with the same address. Expect a duplicate notice, one row and no extra emails. For a new attempt with a different address on staging, change the configured test address first.

## Team follow-up

- The saved row contains UTC submission time, adult contact name, email, estimated adults and children, optional question, and language. Use the **Follow-up** column for staff notes. Do not collect children’s names, passport numbers or payment details here.
- On the live system, the contact receives a receipt in the form language. Replying to it reaches the team. The team receives a separate message and can reply directly to the family to confirm interest and share plans. Check the sheet even if email is unavailable.
- The first submission for each case-insensitive email address is retained. Future edits are handled by email. The first seven columns and the named ranges support storage and duplicate protection. Removing a row alone does not release its email address for a new submission.
- A failed save sends no emails. Either email may fail independently after a save. Use the sheet for manual follow-up. Repeated submission does not retry email delivery.

## Local checks

In `api`, run `python3 -m unittest discover -s tests` with the existing requirements installed. These tests mock Google Sheets and Resend. In `react-with-flask`, run `node tests/smoke-site.mjs`, `node tests/smoke-pricing.mjs` and `npm run build`.
