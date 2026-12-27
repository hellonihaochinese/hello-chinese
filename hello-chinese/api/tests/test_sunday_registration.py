"""Sunday registration from Flask through both sheet rows and the email template."""
import os
import unittest
from unittest.mock import patch

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from api import app

from services.sheets_service import EVENT_TAB, SUNDAY_HEADERS, SUNDAY_TAB
from services.spring_registration import DATES, EVENT_DATE, TERM

PATH = "/sunday-registration-email"


def form():
    def student(name):
        return {
            "student": {"name": name, "age": 7, "dob": "2019-04-24", "grade": "2"},
            "planId": 1, "levelKey": "step-in", "levelName": "Step-In",
            "sessionDates": list(DATES[:10]),
            "pricing": {
                "components": [{"key": "chinese", "qty": 10, "regular": 400,
                                "price": 360, "savings": 40}],
                "sundays": 10, "perSundayRate": 40, "regularTotal": 400,
                "total": 360, "savings": 40, "savingsApplied": True,
            },
        }
    return {
        "parent": {"name": "Test Parent", "email": "parent@example.org", "phone": "2025550100"},
        "term": TERM, "language": "en", "submittedAt": "2026-12-27T17:00:00.000Z",
        "children": [student("Test One"), student("Test Two")],
        "householdSubtotal": 720, "packageSavings": 80, "siblingDiscount": 30,
        "householdTotal": 690, "householdSavings": 110,
        "payment": {"method": "plan", "installments": [
            {"amount": 230, "due": d} for d in ("Jan 24", "Mar 7", "Apr 11")]},
        "policyAcknowledged": True, "termsAccepted": True, "privacy": {"mediaConsent": False},
        "eventRsvp": {"eventDate": EVENT_DATE, "attending": True, "adults": 1, "children": 2},
    }


class SundayRegistrationTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.enterContext(patch.dict(os.environ, {
            "APP_ENV": "testing", "FRONTEND_URL": "", "SHEET_ID": "local-test",
        }))
        self.enterContext(patch("services.spring_registration.today_et", return_value="2026-12-27"))
        self.enterContext(patch("services.email_service.NOTIFY", "team@example.org"))
        self.send = self.enterContext(patch("services.email_service.resend.Emails.send"))
        self.sheet = self.enterContext(patch("services.sheets_service._sheets")).return_value
        self.book = {"sheets": [{"properties": {"title": name, "sheetId": i}}
                                for i, name in enumerate((SUNDAY_TAB, EVENT_TAB), 1)],
                     "namedRanges": []}
        self.sheet.get.return_value.execute.return_value = self.book
        self.sheet.values.return_value.get.return_value.execute.return_value = {"values": [["Submitted At"]]}
        self.write = self.sheet.batchUpdate.return_value.execute
        self.write.side_effect = self.save

    def save(self):
        self.send.assert_not_called()
        self.operations = self.sheet.batchUpdate.call_args.kwargs["body"]["requests"]
        marker = self.operations[-1]["addNamedRange"]["namedRange"]
        self.book["namedRanges"].append(marker)

    def post(self, **updates):
        return self.client.post(PATH, json=form() | updates)

    def test_math_grades_checked_before_saving_and_kept_per_child(self):
        children = form()["children"]
        # Math-only and Chinese-only have the same dates, price and discount.
        for child in children:
            child.update(planId=6, levelKey="math", levelName="Math Enrichment")
            child["pricing"]["components"][0]["key"] = "math"
        children[0]["student"]["grade"] = "Kindergarten"
        del children[1]["student"]["grade"]
        self.assertEqual(self.post(children=children).status_code, 400)
        self.write.assert_not_called()
        self.send.assert_not_called()

        children[1]["student"]["grade"] = "Grade 4"
        self.assertTrue(self.post(children=children).json["emailSent"])
        rows = self.operations[0]["appendCells"]["rows"]
        grade_column = SUNDAY_HEADERS.index("Grade")
        grades = [r["values"][grade_column]["userEnteredValue"]["stringValue"] for r in rows]
        self.assertEqual(grades, ["Kindergarten", "Grade 4"])
        for grade in grades:
            self.assertNotIn(grade, self.send.call_args.args[0]["html"])

    def test_saved_registration_matches_family_and_staff_confirmation(self):
        self.assertTrue(self.post().json["emailSent"])
        students, event = [op["appendCells"] for op in self.operations[:2]]
        self.assertEqual((students["sheetId"], event["sheetId"]), (1, 2))
        self.assertEqual((len(students["rows"]), len(event["rows"])), (2, 1))

        def values(row):
            return [next(iter(cell["userEnteredValue"].values())) for cell in row["values"]]

        for row, name in zip(students["rows"], ("Test One", "Test Two")):
            data = dict(zip(SUNDAY_HEADERS, values(row)))
            self.assertEqual(data["Student Name"], name)
            self.assertEqual(data["Student Tuition"], 360)
            self.assertEqual(data["Household Total"], 690)
            self.assertEqual(data["Sibling Discount"], 30)
            self.assertEqual(data["Installments"], "Jan 24: $230 | Mar 7: $230 | Apr 11: $230")
            self.assertEqual(data["Media Consent"], "No")
        self.assertEqual(values(event["rows"][0])[4:], [EVENT_DATE, "Yes", 1, 2, 3])
        message = self.send.call_args.args[0]
        self.assertEqual(message["to"], ["parent@example.org", "team@example.org"])
        for text in ("Test One", "Test Two", "$800", "&minus;$80", "&minus;$30", "$690", "$230"):
            self.assertIn(text, message["html"])
        self.assertTrue(self.post().json["duplicate"])
        self.write.assert_called_once()
        self.send.assert_called_once()

    def test_language_switch_does_not_duplicate_the_same_draft(self):
        plan = form()["payment"]
        for item, due in zip(plan["installments"], ["2027-01-24", "2027-03-07", "2027-04-11"]):
            item["iso"] = due
        self.assertTrue(self.post(payment=plan).json["emailSent"])
        plan["installments"][0]["due"] = "1月24日"
        self.assertTrue(self.post(payment=plan, language="zh").json["duplicate"])
        self.write.assert_called_once()
        self.send.assert_called_once()

    def test_another_submission_from_the_same_family_is_allowed(self):
        self.assertTrue(self.post().json["emailSent"])
        self.send.reset_mock()
        self.assertTrue(self.post(submittedAt="2026-12-29T12:45:00Z").json["emailSent"])
        self.assertEqual(self.write.call_count, 2)

    def test_invalid_pricing_has_no_side_effects(self):
        self.assertEqual(self.post(householdTotal=675).status_code, 400)
        self.write.assert_not_called()
        self.send.assert_not_called()

    def test_sheet_failure_does_not_send(self):
        self.write.side_effect = RuntimeError("Sheet write failed")
        self.assertEqual(self.post().status_code, 503)
        self.send.assert_not_called()

    def test_saved_before_timeout_still_gets_one_confirmation(self):
        def save_then_lose_reply():
            self.save()
            raise TimeoutError()
        self.write.side_effect = save_then_lose_reply
        self.assertTrue(self.post().json["emailSent"])
        self.assertTrue(self.post().json["duplicate"])
        self.write.assert_called_once()
        self.send.assert_called_once()

    def test_failed_notification_keeps_reservation(self):
        self.send.side_effect = RuntimeError("Email unavailable")
        result = self.post()
        self.assertEqual(result.status_code, 200)
        self.assertFalse(result.json["emailSent"])
        self.assertTrue(self.post().json["duplicate"])
        self.write.assert_called_once()

    def test_staging_checks_inbox_and_workbook_before_save(self):
        with patch.dict(os.environ, {
            "APP_ENV": "staging", "STAGING_EMAIL_ENABLED": "true",
            "STAGING_TEST_SHEET_ID": "wrong", "STAGING_TEST_EMAIL": "parent@example.org",
        }):
            self.assertEqual(self.post().status_code, 503)
            os.environ["STAGING_TEST_SHEET_ID"] = "local-test"
            os.environ["STAGING_TEST_EMAIL"] = "other@example.org"
            self.assertEqual(self.post().status_code, 503)
            self.write.assert_not_called()
            self.send.assert_not_called()
            os.environ["STAGING_TEST_EMAIL"] = "parent@example.org"
            self.assertTrue(self.post().json["emailSent"])
            self.assertEqual(self.send.call_args.args[0]["to"], ["parent@example.org"])
