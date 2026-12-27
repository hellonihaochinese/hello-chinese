"""Family registration through Flask, with all external writes mocked."""
import os
import unittest
from unittest.mock import patch

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from api import app

from services.sheets_service import EVENT_HEADERS, EVENT_FORM_HEADERS, EVENT_TAB
from services.spring_registration import EVENT_DATE


def family():
    return {
        "eventDate": EVENT_DATE, "language": "en", "enrolled": False,
        "parent": {"name": "Test Family", "email": "test@example.org", "phone": "+1 (202) 555-0150"},
        "adults": 2, "children": [{"name": "Child One", "age": 2.5, "grade": "Pre-K"},
                                  {"name": "Child Two", "age": 7, "grade": "Grade 2"}],
    }


class EventTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.enterContext(patch.dict(os.environ, {"APP_ENV": "testing", "FRONTEND_URL": ""}))
        self.today = self.enterContext(patch("services.lunar_new_year.today_et", return_value=EVENT_DATE))
        self.delivery = self.enterContext(patch("services.email_service.resend.Emails.send"))
        self.provider = self.enterContext(patch("services.sheets_service._sheets"))
        sheets = self.provider.return_value
        sheets.get.return_value.execute.return_value = {"sheets": [{"properties": {"title": EVENT_TAB}}]}
        self.values = sheets.values.return_value
        self.history()

    def history(self, prior=None, header=EVENT_HEADERS):
        self.values.batchGet.return_value.execute.return_value = {
            "valueRanges": [{"values": [header]}, {"values": prior or []}]
        }

    def post(self, **changes):
        return self.client.post("/lunar-new-year-registration", json=family() | changes)

    def test_guest_one_fee_for_whole_family_and_no_child_info_in_email(self):
        result = self.post(admissionDue=0, paid=True, total=99)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json, {"registered": True, "emailSent": True, "admissionDue": 20})
        extension = self.values.update.call_args.kwargs
        self.assertEqual(extension["range"], f"'{EVENT_TAB}'!J1")
        self.assertEqual(extension["body"]["values"], [EVENT_FORM_HEADERS])
        args = self.values.append.call_args.kwargs
        self.assertEqual(args["valueInputOption"], "RAW")
        row, = args["body"]["values"]
        self.assertEqual(row[4:10], [EVENT_DATE, "Yes", 2, 2, 4, "+1 (202) 555-0150"])
        self.assertIn("Child One | Pre-K | 2.5", row[10])
        self.assertIn("Child Two | Grade 2 | 7", row[10])
        self.assertEqual(row[11:], ["No", 20, "Event form"])
        message = self.delivery.call_args.args[0]
        self.assertIn("test@example.org", message["to"])
        self.assertEqual(message["subject"], "Hello Chinese | Chinese New Year — Registration Confirmed")
        self.assertIn("<li>2 adults</li>", message["html"])
        self.assertIn("<li>2 children</li>", message["html"])
        self.assertIn("4 attendees in total", message["html"])
        for detail in ("$20", "Year of the Goat gift bag", "snacks", "drinks", "activities"):
            self.assertIn(detail, message["html"])
        self.assertNotIn("Child One", message["html"])

    def test_registered_free_chinese_and_prior_decline(self):
        self.history([["Test Family", "test@example.org", EVENT_DATE, "No"]],
                     EVENT_HEADERS + EVENT_FORM_HEADERS)
        result = self.post(language="zh", enrolled=True, adults=0, admissionDue=100)
        self.assertEqual(result.json["admissionDue"], 0)
        self.values.update.assert_not_called()
        row, = self.values.append.call_args.kwargs["body"]["values"]
        self.assertEqual(row[11:13], ["Yes", 0])
        message = self.delivery.call_args.args[0]
        self.assertIn("免费参加", message["html"])
        self.assertIn("共 2 人参加", message["html"])
        self.assertIn("春节活动", message["subject"])

    def test_existing_attendance_preserved_without_disclosing_registration(self):
        self.history([[" Test family ", "TEST@example.org", EVENT_DATE, "Yes"]])
        result = self.post()
        self.assertEqual(result.status_code, 409)
        self.assertNotIn("example.org", result.json["error"])
        self.values.append.assert_not_called()
        self.values.update.assert_not_called()
        self.delivery.assert_not_called()

    def test_new_tab_and_existing_staff_columns(self):
        self.values.batchGet.return_value.execute.return_value = {"valueRanges": [{}, {}]}
        self.assertEqual(self.post().status_code, 200)
        args = self.values.update.call_args.kwargs
        self.assertEqual(args["range"], f"'{EVENT_TAB}'!A1")
        self.assertEqual(args["body"]["values"], [EVENT_HEADERS + EVENT_FORM_HEADERS])
        self.history(header=EVENT_HEADERS + ["Staff notes"])
        with self.assertLogs("api", level="ERROR"):
            self.assertEqual(self.post().status_code, 503)
        self.values.update.assert_called_once()
        self.values.append.assert_called_once()
        self.delivery.assert_called_once()

    def test_invalid_or_closed_no_side_effects(self):
        parent, child = family()["parent"], family()["children"][0]
        invalid = [
            {"eventDate": "2027-02-08"}, {"language": None}, {"enrolled": "false"},
            {"adults": -1}, {"adults": True}, {"adults": 1.5}, {"adults": 1000},
            {"parent": parent | {"phone": "555"}}, {"parent": parent | {"name": " "}},
            {"parent": parent | {"email": "test@example.org\ncc@example.org"}},
            {"children": []}, {"children": [child] * 51}, {"children": [None]},
            {"children": [child | {"grade": ""}]}, {"children": [child | {"name": ""}]},
        ]
        for age in (True, -1, 19, "3", None, float("nan")):
            invalid.append({"children": [child, child | {"age": age}]})
        for fields in invalid:
            with self.subTest(fields=fields):
                self.assertEqual(self.post(**fields).status_code, 400)
        self.today.return_value = "2027-02-08"
        self.assertEqual(self.post().status_code, 410)
        self.provider.assert_not_called()
        self.delivery.assert_not_called()

    def test_staging_gate_before_writes(self):
        with patch.dict(os.environ, {"APP_ENV": "staging", "STAGING_EMAIL_ENABLED": "true",
                                    "STAGING_TEST_SHEET_ID": "sandbox", "SHEET_ID": "sandbox",
                                    "STAGING_TEST_EMAIL": "test@example.org"}):
            with self.assertLogs("api", level="ERROR"):
                self.assertEqual(self.post(parent=family()["parent"] | {"email": "other@example.org"}).status_code, 503)
            self.provider.assert_not_called()
            self.assertEqual(self.post().status_code, 200)
            self.assertEqual(self.delivery.call_args.args[0]["to"], ["test@example.org"])

    def test_durable_save_required_email_failure_does_not_undo_registration(self):
        with self.assertLogs("api", level="ERROR"):
            self.values.append.return_value.execute.side_effect = RuntimeError("storage unavailable")
            self.assertEqual(self.post().status_code, 503)
            self.delivery.assert_not_called()
            self.values.append.return_value.execute.side_effect = None
            self.delivery.side_effect = RuntimeError("email unavailable")
            with self.assertLogs("services.email_service", level="ERROR"):
                result = self.post()
            self.assertEqual(result.json, {"registered": True, "admissionDue": 20, "emailSent": False})
