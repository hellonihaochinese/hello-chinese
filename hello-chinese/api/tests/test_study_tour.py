"""Study tour interest. All Google Sheets and Resend traffic is mocked."""
import os
import unittest
from unittest.mock import patch

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from api import app

from services.email_service import NOTIFY
from services.study_tour_sheet import HEADERS, TAB

ENDPOINT = "/study-tour-interest"
CONTACT = {
    "name": "Test Contact", "email": "family+tour@example.org", "language": "en",
    "adults": 2, "children": 1, "website": "",
}


def status(*markers):
    return {"sheets": [{"properties": {"title": TAB, "sheetId": 5}}],
            "namedRanges": list(markers)}


class StudyTourTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.enterContext(patch.dict(os.environ, {
            "APP_ENV": "testing", "FRONTEND_URL": "", "SHEET_ID": "sandbox",
        }))
        self.enterContext(patch("services.sheets_service.SHEET_ID", "sandbox"))
        self.send = self.enterContext(patch("services.study_tour.resend.Emails.send"))
        self.provider = self.enterContext(patch("services.sheets_service._sheets"))
        sheet = self.provider.return_value
        self.lookup = sheet.get.return_value.execute
        self.lookup.return_value = status()
        self.headers = sheet.values.return_value.get.return_value.execute
        self.headers.return_value = {"values": [HEADERS + ["Staff comments"]]}
        self.batch = sheet.batchUpdate

    def post(self, **changes):
        return self.client.post(ENDPOINT, json=CONTACT | changes)

    def requests(self):
        return self.batch.call_args.kwargs["body"]["requests"]

    def test_new_tab_writes_only_contact_details_before_notifying(self):
        self.lookup.return_value = {"sheets": []}
        self.headers.return_value = {}
        self.batch.return_value.execute.return_value = {
            "replies": [{"addSheet": {"properties": {"sheetId": 5}}}],
        }
        result = self.post(name=" 周老师 ", notes="=1+1\n<test>", childName="ignored",
                           submittedAt="forged", language="zh")
        self.assertEqual(result.json, dict(success=True, duplicate=False, emailSent=True, teamNotified=True))
        self.assertEqual(self.batch.call_args_list[0].kwargs["body"]["requests"][0]["addSheet"]
                         ["properties"]["title"], "China Study Tour 2027")
        marker, header, row = self.requests()
        self.assertIn("addNamedRange", marker)
        self.assertIn("updateCells", header)
        cells = [c["userEnteredValue"] for c in row["appendCells"]["rows"][0]["values"]]
        self.assertTrue(cells[0]["stringValue"].endswith("+00:00"))
        self.assertEqual(cells[1:], [
            {"stringValue": "周老师"}, {"stringValue": CONTACT["email"]},
            {"numberValue": 2}, {"numberValue": 1}, {"stringValue": "=1+1\n<test>"}, {"stringValue": "zh"},
        ])
        family, team = (call.args[0] for call in self.send.call_args_list)
        self.assertEqual((family["to"], family["reply_to"]), ([CONTACT["email"]], [NOTIFY]))
        self.assertEqual((team["to"], team["reply_to"]), ([NOTIFY], [CONTACT["email"]]))
        self.assertIn("尚未预订名额", family["text"])
        self.assertNotIn("=1+1", family["text"])
        self.assertIn("&lt;test&gt;", team["html"])
        self.assertIn("周老师", team["text"])

    def test_duplicate_keeps_original_and_sends_nothing(self):
        self.assertEqual(self.post(children=0).status_code, 200)
        self.assertIn("does not reserve a spot", self.send.call_args_list[0].args[0]["text"])
        marker, row = self.requests()
        self.lookup.return_value = status(marker["addNamedRange"]["namedRange"])
        result = self.post(email=" FAMILY+TOUR@example.org ", notes="Changed", name="Other", children=20)
        self.assertEqual(result.json, dict(success=True, duplicate=True, emailSent=False, teamNotified=False))
        self.batch.assert_called_once()
        self.assertEqual(self.send.call_count, 2)

    def test_duplicate_race_and_timeout_are_resolved_by_write_identity(self):
        self.batch.return_value.execute.side_effect = TimeoutError()
        for ours in (False, True):
            with self.subTest(ours=ours):
                def after_write():
                    marker = self.requests()[0]["addNamedRange"]["namedRange"]
                    return status(marker if ours else marker | {"name": "OTHER"})

                # Re-read the marker actually submitted on this attempt.
                states = iter([status, after_write])
                self.lookup.side_effect = lambda: next(states)()
                result = self.post()
                self.assertEqual(result.json["duplicate"], not ours)
                self.assertEqual(result.json["teamNotified"], ours)
        self.assertEqual(self.send.call_count, 2)

    def test_invalid_post_never_writes_or_sends(self):
        for bad in (
            {"email": "bad@host"}, {"email": "a..b@example.org"}, {"email": "a@b.co\nbcc:x@y.org"},
            {"email": "a" * 65 + "@example.org"}, {"name": ""}, {"name": "x" * 101},
            {"name": "line\nbreak"}, {"language": []}, {"language": "fr"}, {"adults": 0},
            {"adults": True}, {"adults": 21}, {"children": -1}, {"children": 21}, {"children": 1.5},
            {"children": "0"}, {"notes": 42}, {"notes": "x" * 601}, {"website": "https://spam.invalid"},
        ):
            with self.subTest(bad=bad):
                self.assertEqual(self.post(**bad).status_code, 400)
        self.assertEqual(self.client.post(ENDPOINT, json=[]).status_code, 400)
        self.assertEqual(self.post(notes="x" * 18000).status_code, 413)
        self.provider.assert_not_called()
        self.send.assert_not_called()

    def test_staging_restrictions_before_save_and_on_both_emails(self):
        with patch.dict(os.environ, {
            "FRONTEND_URL": "https://hello-chinese-staging-frontend.onrender.com/",
            "STAGING_EMAIL_ENABLED": "true", "STAGING_TEST_SHEET_ID": "sandbox",
            "STAGING_TEST_EMAIL": CONTACT["email"],
        }):
            with self.assertLogs("api", level="ERROR"):
                self.assertEqual(self.post(email="other@example.org").status_code, 503)
                with patch.dict(os.environ, {"STAGING_EMAIL_ENABLED": "false"}):
                    self.assertEqual(self.post().status_code, 503)
                with patch.dict(os.environ, {"STAGING_TEST_SHEET_ID": "wrong"}):
                    self.assertEqual(self.post().status_code, 503)
            self.provider.assert_not_called()
            self.assertEqual(self.post().status_code, 200)
            self.assertEqual(self.send.call_count, 2)
            for call in self.send.call_args_list:
                msg = call.args[0]
                self.assertEqual(msg["to"], [CONTACT["email"]])
                self.assertEqual(msg["reply_to"], [CONTACT["email"]])
                self.assertTrue(msg["subject"].startswith("[STAGING TEST] "))

    def test_storage_required_and_unknown_headers_preserved(self):
        with self.assertLogs("api", level="ERROR") as logs:
            self.headers.return_value = {"values": [["Unrelated"]]}
            self.assertEqual(self.post().status_code, 503)
            self.batch.assert_not_called()
            self.headers.return_value = {"values": [HEADERS]}
            self.batch.return_value.execute.side_effect = RuntimeError(CONTACT["email"])
            self.assertEqual(self.post().status_code, 503)
            self.provider.return_value = None
            self.assertEqual(self.post().status_code, 503)
        self.assertNotIn(CONTACT["email"], str(logs.output))
        self.send.assert_not_called()

    def test_each_delivery_independent_after_save(self):
        self.send.side_effect = [RuntimeError(), {}, {}, RuntimeError()]
        with self.assertLogs("api", level="ERROR"):
            a, b = self.post(), self.post(email="other@example.org")
        self.assertEqual(a.json, dict(success=True, duplicate=False, emailSent=False, teamNotified=True))
        self.assertEqual(b.json, dict(success=True, duplicate=False, emailSent=True, teamNotified=False))
