"""Exercise the inquiry endpoint without contacting Google Sheets or Resend."""
import os
import unittest
from unittest.mock import patch
from uuid import uuid4

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from api import app

from services.email_service import NOTIFY
from services.testing_inquiry import HEADERS, TAB

ENDPOINT = "/testing-inquiry"
FORM = {
    "requestId": str(uuid4()), "lang": "en", "contactType": "parent",
    "parentName": "Test Parent", "email": "family+exam@example.org", "phone": "+1 (202) 555-0123",
    "studentName": "Test Child", "grade": "3", "program": "yes", "years": "2",
    "programDetails": "  Example School\r\nTwo days a week  ",
    "exam": "yct", "level": "2", "placement": "yes", "notes": "=1+1\n<private>",
}


class TestingInquiryTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.enterContext(patch.dict(os.environ, {
            "APP_ENV": "testing", "FRONTEND_URL": "", "SHEET_ID": "sandbox",
        }))
        self.enterContext(patch("services.sheets_service.SHEET_ID", "sandbox"))
        self.provider = self.enterContext(patch("services.sheets_service._sheets"))
        sheet = self.provider.return_value
        self.lookup = sheet.get.return_value.execute
        self.lookup.return_value = {"sheets": [{"properties": {"title": TAB, "sheetId": 9}}]}
        self.headers = sheet.values.return_value.get.return_value.execute
        self.headers.return_value = {"values": [HEADERS]}
        self.batch = sheet.batchUpdate
        self.send = self.enterContext(patch("resend.Emails.send"))

    def post(self, **changes):
        return self.client.post(ENDPOINT, json=FORM | changes)

    def requests(self):
        return self.batch.call_args.kwargs["body"]["requests"]

    def test_new_tab_and_two_receipts_after_save(self):
        self.lookup.return_value = {"sheets": []}
        self.headers.return_value = {}
        self.batch.return_value.execute.return_value = {
            "replies": [{"addSheet": {"properties": {"sheetId": 9}}}],
        }
        self.send.side_effect = lambda _: self.assertEqual(self.batch.return_value.execute.call_count, 2)
        result = self.post()
        self.assertEqual(result.json, dict(success=True, duplicate=False, emailSent=True, teamNotified=True))
        create = self.batch.call_args_list[0].kwargs["body"]["requests"][0]["addSheet"]
        self.assertEqual(create["properties"]["title"], "Testing Inquiries")
        marker, header, row = self.requests()
        self.assertIn("addNamedRange", marker)
        self.assertIn("updateCells", header)
        cells = [c["userEnteredValue"] for c in row["appendCells"]["rows"][0]["values"]]
        self.assertEqual(len(cells), len(HEADERS))
        self.assertTrue(cells[0]["stringValue"].endswith("+00:00"))
        self.assertEqual(cells[1:9], [{"stringValue": v} for v in [
            "Test Parent", FORM["email"], "Test Child", "Parent", FORM["phone"], "Grade 3",
            "Chinese immersion program — Yes\nExample School\nTwo days a week",
        ]] + [{"numberValue": 2}])
        self.assertEqual(cells[9:], [{"stringValue": v} for v in [
            "YCT", "Level 2", "Yes", FORM["notes"], "en", FORM["requestId"],
        ]])
        family, team = (c.args[0] for c in self.send.call_args_list)
        self.assertEqual((family["to"], family["reply_to"]), ([FORM["email"]], [NOTIFY]))
        self.assertEqual((team["to"], team["reply_to"]), ([NOTIFY], [FORM["email"]]))
        self.assertIn("YCT · Level 2", family["text"])
        self.assertIn("short placement assessment", family["text"])
        self.assertIn("Exam fees vary by exam and level", family["text"])
        self.assertIn("exact fee", family["html"])
        self.assertIn("share the exact fee", team["text"])
        self.assertNotIn("$", family["text"])
        self.assertIn("No exam or assessment has been booked", family["text"])
        self.assertIn(FORM["requestId"], team["text"])
        self.assertIn(TAB, team["text"])
        for value in (FORM["studentName"], FORM["phone"], "<private>", "Example School", "Two days a week", FORM["parentName"]):
            self.assertNotIn(value, str([family, team]))

    def test_study_years_preserve_whole_years_and_ranges_in_existing_column(self):
        choices = {
            **{str(n): {"numberValue": n} for n in range(10)},
            "lt1": {"stringValue": "Less than 1 year"},
            "10+": {"stringValue": "10 years or more"},
        }
        for value, expected in choices.items():
            with self.subTest(years=value):
                self.assertEqual(self.post(years=value, requestId=str(uuid4())).status_code, 200)
                cells = self.requests()[-1]["appendCells"]["rows"][0]["values"]
                self.assertEqual(cells[HEADERS.index("Years Studying Chinese")]["userEnteredValue"], expected)

    def test_exam_options_and_self_inquiry(self):
        for exam, level, label in (
            ("hsk", "7-9", "七至九级"), ("hsk", "6", "6 级"), ("hsk", "unsure", "级别待定"),
            ("yct", "speaking-basic", "初级口试"), ("yct", "speaking-intermediate", "中级口试"),
            ("yct", "4", "4 级"), ("unsure", "unsure", "考试类别和级别待定"),
        ):
            with self.subTest(exam=exam, level=level):
                response = self.post(contactType="self", studentName=FORM["parentName"], lang="zh",
                                     exam=exam, level=level, grade="adult", years="0", program="no", programDetails="",
                                     placement="no", notes="", requestId=str(uuid4()))
                self.assertEqual(response.status_code, 200)
                family, team = (c.args[0] for c in self.send.call_args_list[-2:])
                self.assertIn(label, family["text"])
                self.assertIn("尚未完成正式考试报名", family["text"])
                self.assertIn("考试费用因考试类别和级别而异", family["text"])
                self.assertNotIn("$", family["text"])
                cells = self.requests()[-1]["appendCells"]["rows"][0]["values"]
                self.assertEqual(cells[7]["userEnteredValue"]["stringValue"], "Chinese major — No")
                self.assertIn("No placement assessment requested", team["text"])

    def test_self_major_and_parent_no_details(self):
        major = "中文专业\n语言与文学"
        self.assertEqual(self.post(contactType="self", studentName=FORM["parentName"], grade="college",
                                   programDetails=major).status_code, 200)
        cells = self.requests()[-1]["appendCells"]["rows"][0]["values"]
        self.assertEqual(cells[7]["userEnteredValue"]["stringValue"], "Chinese major — Yes\n" + major)
        self.assertNotIn("语言与文学", str(self.send.call_args_list))
        self.assertEqual(self.post(requestId=str(uuid4()), program="no", programDetails="").status_code, 200)
        cells = self.requests()[-1]["appendCells"]["rows"][0]["values"]
        self.assertEqual(cells[7]["userEnteredValue"]["stringValue"], "Chinese immersion program — No")

    def test_invalid_requests_do_not_save_or_notify(self):
        for changes in (
            {"programDetails": ""}, {"programDetails": "  \u3000\n"}, {"programDetails": True},
            {"programDetails": "x" * 501}, {"programDetails": "Hello\0"}, {"program": "no"},
            {"program": "maybe"}, {"grade": "13"}, {"grade": False}, {"placement": "maybe"},
            {"contactType": "other"}, {"contactType": "self"}, {"studentName": " "},
            {"years": 2}, {"years": "1e1"}, {"years": "-1"}, {"years": "100.1"}, {"years": "1.25"},
            {"years": ""}, {"years": "0.4"}, {"years": "2.5"}, {"years": "01"}, {"years": "10"},
            {"phone": "abcdefghi"}, {"phone": "123456"}, {"phone": "1" * 16}, {"phone": "1+2223333"},
            {"phone": "7777777" + "-" * 24}, {"notes": "\0"}, {"notes": "x" * 501},
            {"email": "bad@mail"}, {"email": "x@test.org\nbcc:other@test.org"},
            {"exam": "other", "level": "unsure"}, {"level": "5"}, {"level": "7-9"},
            {"exam": "hsk", "level": "7"}, {"exam": "hsk", "level": "speaking-basic"},
            {"exam": "unsure"}, {"requestId": "bad"}, {"age": 9}, {"lang": "fr"},
        ):
            with self.subTest(changes=changes):
                self.assertEqual(self.post(**changes).status_code, 400)
        for key in FORM:
            without = {k: v for k, v in FORM.items() if k != key}
            self.assertEqual(self.client.post(ENDPOINT, json=without).status_code, 400)
        self.assertEqual(self.post(notes="x" * 17000).status_code, 413)
        self.provider.assert_not_called()
        self.send.assert_not_called()

    def test_retry_is_acknowledged_and_conflicting_id_is_rejected(self):
        self.assertEqual(self.post().status_code, 200)
        self.lookup.return_value["namedRanges"] = [self.requests()[0]["addNamedRange"]["namedRange"]]
        self.assertEqual(self.post().json, dict(success=True, duplicate=True, emailSent=False, teamNotified=False))
        self.assertEqual(self.post(level="3").status_code, 409)
        self.assertEqual(self.post(programDetails="Different school").status_code, 409)
        self.batch.assert_called_once()
        self.assertEqual(self.send.call_count, 2)
        self.assertEqual(self.post(studentName="Sibling", requestId=str(uuid4())).status_code, 200)
        self.assertEqual(self.send.call_count, 4)

    def test_failed_save_and_independent_delivery_failures(self):
        with self.assertLogs("api", level="ERROR") as logs:
            self.headers.return_value = {"values": [["Unrelated"]]}
            self.assertEqual(self.post().status_code, 503)
            self.batch.assert_not_called()
            self.send.assert_not_called()
            self.headers.return_value = {"values": [HEADERS]}
            self.send.side_effect = [RuntimeError(FORM["email"]), {}, {}, RuntimeError(FORM["studentName"])]
            a, b = self.post(), self.post(requestId=str(uuid4()))
        self.assertEqual(a.json, dict(success=True, duplicate=False, emailSent=False, teamNotified=True))
        self.assertEqual(b.json, dict(success=True, duplicate=False, emailSent=True, teamNotified=False))
        self.assertNotIn(FORM["email"], str(logs.output))
        self.assertNotIn(FORM["studentName"], str(logs.output))

    def test_staging_preflight_and_routing(self):
        with patch.dict(os.environ, {
            "APP_ENV": "staging", "STAGING_TEST_SHEET_ID": "sandbox",
            "STAGING_EMAIL_ENABLED": "true", "STAGING_TEST_EMAIL": FORM["email"],
        }):
            with self.assertLogs("api", level="ERROR"):
                self.assertEqual(self.post(email="other@example.org").status_code, 503)
                with patch.dict(os.environ, {"STAGING_TEST_SHEET_ID": "wrong"}):
                    self.assertEqual(self.post().status_code, 503)
                with patch.dict(os.environ, {"STAGING_EMAIL_ENABLED": "false"}):
                    self.assertEqual(self.post().status_code, 503)
            self.provider.assert_not_called()
            self.send.assert_not_called()
            self.assertEqual(self.post().status_code, 200)
            self.assertEqual(self.send.call_count, 2)
            for call in self.send.call_args_list:
                message = call.args[0]
                self.assertEqual(message["to"], [FORM["email"]])
                self.assertEqual(message["reply_to"], [FORM["email"]])
                self.assertTrue(message["subject"].startswith("[STAGING TEST] "))
