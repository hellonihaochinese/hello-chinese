# Summer 2027 China Study Tour

The bilingual **I’m Interested** button for Beijing, the capital of China, and Shandong Province opens `/study-tour-interest`. A parent or guardian submits one family application. No payment is collected and no places are reserved.

## Deploy to staging

1. Deploy the Flask API and then the React build from the same revision. Keep the frontend SPA rewrite to index.html so that a shared link or a page refresh works. Set `VITE_API_URL` on the frontend to the staging API origin and `FRONTEND_URL` on the API to the staging site origin. The two services use the same path, with GET on the website and POST on the API.
2. Reuse the API service’s existing `GOOGLE_SERVICE_ACCOUNT_JSON`, `SHEET_ID` and `RESEND_API_KEY`. Google Sheets must allow the service account to edit the workbook and create a tab and named ranges. Keep all credentials on the server.
3. Use `APP_ENV=staging`, `STAGING_EMAIL_ENABLED=true` and a dedicated test workbook. Set both `SHEET_ID` and `STAGING_TEST_SHEET_ID` to that workbook’s ID. Enter only the configured `STAGING_TEST_EMAIL` as the contact address on staging. Both the receipt and team notification go to that test inbox. A mismatch blocks both storage and email. The offline hc-preview build never submits.
4. Use sample data only. On the homepage select **I’m Interested** in the China Study Tour section. Try two adults and two children. Verify the individual child entries, parent contact information, total of four and optional question in **China Study Tour 2027 Families**. Verify two emails and send the form again with the same address. Expect a duplicate notice, one row and no extra emails. For a new attempt with a different address on staging, change the configured test address first.

## Family records

- The API creates **China Study Tour 2027 Families** on the first successful submission. Existing records in **China Study Tour 2027** stay in that tab. A family on the original interest list can submit its full details once. Check both tabs when following up with earlier contacts.
- Each row includes the submission time in UTC, parent name, email, phone, adult count, child count, total travelers, child details, notes and form language. Child details list one child per line with name, age, grade and school. The API requires one entry per child and calculates the total from the adult and child counts.
- Limit access to the workbook to staff handling family records. Keep the column order and named ranges intact. The **Follow-up** column is for staff notes. Do not collect passport or payment details here.

## Team follow-up

- The live system sends a receipt in the form language to the parent and a separate notification to `hello.nihao.chinese@gmail.com`. Each message includes the adult count, child count and total. Replies go to the other party. The phone number, children's details and free-form notes stay in the workbook.
- The first detailed submission for each case-insensitive email address is retained. Future edits are handled by email. Removing a row alone does not release its email address for a new submission.
- A failed save sends no emails. Either email may fail independently after a save. Use the sheet for manual follow-up. Repeated submission does not retry email delivery.

## Local checks

In `api`, run `python3 -m unittest discover -s tests` with the existing requirements installed. These tests mock Google Sheets and Resend. In `react-with-flask`, run `node tests/smoke-site.mjs`, `node tests/smoke-pricing.mjs` and `npm run build`.
