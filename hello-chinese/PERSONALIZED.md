# Personalized enrollment applications

Deploy the Flask API first, then the React site from the same revision. Set the frontend’s `VITE_API_URL` to the API origin and the API’s `FRONTEND_URL` to the site origin. Reuse the existing `GOOGLE_SERVICE_ACCOUNT_JSON`, `SHEET_ID` and `RESEND_API_KEY` on the server. The service account needs permission to create a tab and named ranges.

For staging use `APP_ENV=staging`, `STAGING_EMAIL_ENABLED=true` and a dedicated test workbook. Point both `STAGING_TEST_SHEET_ID` and `SHEET_ID` to that workbook. Use only the configured `STAGING_TEST_EMAIL` as the parent email. Both messages go to this test address. A mismatch blocks storage and email.

1. Choose an online group class, the ten-session plan, a payment preference and preferred days. Submit with fictional names. Check for a $350 application in **Personalized Applications** and two messages in the test inbox.
2. Repeat for a single online one-on-one lesson. Check for a separate $60 row without group days. The same family may apply for multiple students. Free trials still use **Free Trial Requests**.
3. No place is confirmed or payment taken. Review the **Follow-up** column and reply to the team notification to confirm arrangements. If email fails, check the workbook directly. Student details stay in the workbook.

`POST /personalized-application` derives tuition on the server. Retries of the same application use the same UUID and create one row. Changing the payload requires a new UUID. Keep the tab’s headers and named ranges intact.

For local checks run `python3 -m unittest discover -s tests` in `api` with the existing dependencies installed. The tests mock both providers.

## Weekend locations

Georgetown, Silver Spring and Rockville Town Center accept non-binding applications at `POST /campus-application`. Check the **Campus Applications** tab and the two receipts in the staging inbox. Verify the selected campus and retry the same request to check for duplicate rows or emails. No tuition is charged or seat reserved. Reply to families when the schedule and tuition are ready. The Yard continues to use Sunday enrollment.
