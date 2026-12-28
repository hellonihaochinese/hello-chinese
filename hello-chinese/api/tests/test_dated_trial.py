"""The Yard trial from Flask to the email payload and Free Trial Requests row."""
import os
import unittest
from unittest.mock import patch

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from api import app

from services.placement import GRADES
from services.sheets_service import FREE_TRIAL_TAB, FREE_TRIAL_HEADERS
from services.spring_registration import DATES
from services.trial_interest import PROGRAMS, consent_label

PATH = "/trial-email"
FORM = {
    "type": "free-trial",
    "parent": {"name": "Test Parent", "email": "parent@example.org", "phone": "+12025550100"},
    "child": {"name": "小华", "age": "7", "grade": "Grade 2", "experience": "lt1"},
    "trialPreference": "Chinese Class Trial", "chinesePlacementConsent": False,
    "mathInterest": "Yes", "mathPlacementConsent": True, "trialDate": "2027-01-24",
    "trialDateLabel": "Jan 24, 2027", "notes": "=1+1",
}
LEGACY = ["Submitted At", "Parent Name", "Parent Email", "Parent Phone", "Child Name",
          "Child Age", "Experience", "Trial Preference", "Math Interest", "Trial Date", "Notes"]
EXTRA = ["Grade", "Chinese Placement Consent", "Math Placement Consent"]


class DatedTrialTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.clock = self.enterContext(patch("services.spring_registration.today_et", return_value="2026-12-27"))
        self.mail = self.enterContext(patch("api.send_free_trial_email"))
        self.sheets = self.enterContext(patch("services.sheets_service._sheets"))
        self.book = self.sheets.return_value
        self.book.get.return_value.execute.return_value = {"sheets": [{"properties": {"title": FREE_TRIAL_TAB}}]}
        self.values = self.book.values.return_value
        self.read = self.values.get.return_value.execute
        self.read.return_value = {"values": [LEGACY + EXTRA]}

    def row(self):
        write = self.values.append.call_args.kwargs
        self.assertEqual(write["valueInputOption"], "RAW")
        self.assertEqual(write["insertDataOption"], "INSERT_ROWS")
        return write["body"]["values"][0]

    def test_opening_trial_form_does_not_submit_or_access_sheets(self):
        origin = "http://localhost:5173"
        response = self.client.get("/trial-ready", headers={"Origin": origin})
        self.assertEqual(response.status_code, 204)
        self.assertEqual(response.data, b"")
        self.assertEqual(response.headers["Access-Control-Allow-Origin"], origin)
        self.assertTrue(response.cache_control.no_store)
        self.assertEqual(self.client.post("/trial-ready").status_code, 405)
        self.mail.assert_not_called()
        self.sheets.assert_not_called()

    def test_consent_independent_for_every_grade_and_interest(self):
        for grade in GRADES:
            for chinese in (True, False):
                for math in (True, False, None):
                    with self.subTest(grade=grade, chinese=chinese, math=math):
                        data = FORM | {"child": FORM["child"] | {"grade": grade},
                                       "chinesePlacementConsent": chinese, "mathPlacementConsent": math}
                        if math is None:
                            data["mathInterest"] = "No"
                            del data["mathPlacementConsent"]
                        self.assertEqual(self.client.post(PATH, json=data).status_code, 200)
                        self.mail.assert_called_with(data)
                        self.assertEqual(self.row()[8:], [
                            data["mathInterest"], "Jan 24, 2027", "=1+1", grade,
                            "Yes" if chinese else "No", {True: "Yes", False: "No", None: "Not applicable"}[math],
                        ])
        self.values.update.assert_not_called()

    def test_reject_missing_invalid_and_contradictory_answers_before_delivery(self):
        invalid = [[], 5, None, {"type": "free-trial"}, FORM | {"parent": []}, FORM | {"child": 5},
                   FORM | {"type": "trial-interest"}, FORM | {"mathInterest": "Not answered"},
                   FORM | {"trialPreference": "Chinese Class + Tutoring Trial"},
                   FORM | {"child": {k: v for k, v in FORM["child"].items() if k != "grade"}},
                   FORM | {"child": FORM["child"] | {"experience": "unknown"}},
                   FORM | {"parent": FORM["parent"] | {"email": "a@b.org,other@example.org"}},
                   FORM | {"parent": FORM["parent"] | {"phone": "  "}},
                   FORM | {"notes": "x" * 1001}, FORM | {"submittedAt": "client time"}]
        for key in ("chinesePlacementConsent", "mathInterest", "mathPlacementConsent", "trialPreference"):
            invalid.append({k: v for k, v in FORM.items() if k != key})
        for value in (None, 0, 1, "", "false", "Yes", "true", [], {}):
            self.assertEqual(consent_label(value), "Not applicable")
            invalid.extend([FORM | {key: value} for key in ("chinesePlacementConsent", "mathPlacementConsent")])
            invalid.append(FORM | {"child": FORM["child"] | {"grade": value}})
        for value in (True, False, None):
            invalid.append(FORM | {"mathInterest": "No", "mathPlacementConsent": value})
        for data in invalid:
            with self.subTest(data=data):
                self.assertEqual(self.client.post(PATH, json=data).status_code, 400)
        self.assertEqual(self.client.post(PATH, json=FORM | {"notes": "x" * 17000}).status_code, 413)
        self.mail.assert_not_called()
        self.sheets.assert_not_called()

    def test_invalid_trial_contact_never_sends_or_saves(self):
        undated = {"parentName": "Test", "email": "parent@example.org", "childName": "Student",
                   "program": "online-group", "age": "7"}
        for change in ({"phone": "xyz"}, {"phone": "123456"}, {"phone": "1234567890123456"},
                       {"phone": "+12025550100x"}, {"email": "qa@invalid"},
                       {"email": "name..test@example.org"}, {"email": "a" * 65 + "@example.org"}):
            with self.subTest(change=change):
                dated = FORM | {"parent": FORM["parent"] | change}
                self.assertEqual(self.client.post(PATH, json=dated).status_code, 400)
                self.assertEqual(self.client.post("/trial-interest-email", json=undated | change).status_code, 400)
        self.mail.assert_not_called()
        self.sheets.assert_not_called()

    def test_phone_required_only_for_dated_trial(self):
        undated = {"parentName": "Test", "email": "parent+trial@example.org", "childName": "Student",
                   "program": "online-group", "age": "7"}
        for number in ("", "555-0100", "+1 (202) 555-0100", "202.555.0100", "+8613800000000"):
            with self.subTest(number=number):
                dated = FORM | {"parent": FORM["parent"] | {"phone": number}}
                self.assertEqual(self.client.post(PATH, json=dated).status_code, 200 if number else 400)
                response = self.client.post("/trial-interest-email", json=undated | {"phone": number})
                self.assertEqual(response.status_code, 200)
                self.assertEqual(self.mail.call_args.args[0]["parent"]["phone"], number)

    def test_only_eligible_sundays_and_server_derived_label(self):
        self.clock.return_value = DATES[1]
        for day in (DATES[0], "2027-02-07", "2027-03-01", "", []):
            self.assertEqual(self.client.post(PATH, json=FORM | {"trialDate": day}).status_code, 400)
        self.mail.assert_not_called()
        self.sheets.assert_not_called()
        for day in DATES[1:]:
            data = FORM | {"trialDate": day, "trialDateLabel": "Wrong day"}
            self.assertEqual(self.client.post(PATH, json=data).status_code, 200)
            self.assertEqual(self.mail.call_args.args[0]["trialDateLabel"], self.row()[9])
            self.assertNotEqual(self.row()[9], "Wrong day")
        self.assertEqual(self.row()[9], "May 23, 2027")

    def test_legacy_columns_stay_aligned_and_only_l_to_n_are_added(self):
        self.read.side_effect = [{"values": [LEGACY]}, {}]
        self.assertEqual(self.client.post(PATH, json=FORM).status_code, 200)
        header = self.values.update.call_args.kwargs
        self.assertEqual(header["range"], f"'{FREE_TRIAL_TAB}'!L1:N1")
        self.assertEqual(header["body"]["values"], [EXTRA])
        self.assertEqual(self.row()[1:], [
            "Test Parent", "parent@example.org", "+12025550100", "小华", "7", "lt1",
            "Chinese Class Trial", "Yes", "Jan 24, 2027", "=1+1", "Grade 2", "No", "Yes",
        ])

    def test_new_sheet(self):
        self.book.get.return_value.execute.return_value = {"sheets": []}
        self.read.return_value = {}
        self.assertEqual(self.client.post(PATH, json=FORM).status_code, 200)
        self.book.batchUpdate.assert_called_once()
        header = self.values.update.call_args.kwargs
        self.assertEqual(header["range"], f"'{FREE_TRIAL_TAB}'!A1:N1")
        self.assertEqual(header["body"]["values"], [LEGACY + EXTRA])
        self.assertEqual(header["valueInputOption"], "RAW")
        self.assertEqual(len(self.row()), len(FREE_TRIAL_HEADERS))

    def test_logged_sheet_outage_does_not_request_resubmission_after_email(self):
        self.assertTrue(self.client.post(PATH, json=FORM).json["sheetSaved"])
        self.sheets.return_value = None
        undated = {"parentName": "Test", "email": "parent@example.org", "childName": "Jo",
                   "program": "georgetown", "age": "7"}
        for path, body in ((PATH, FORM), ("/trial-interest-email", undated)):
            self.mail.reset_mock()
            with self.assertLogs(app.logger, level="ERROR"):
                response = self.client.post(path, json=body)
            self.assertEqual(response.status_code, 200)
            self.assertFalse(response.json["sheetSaved"])
            self.mail.assert_called_once()

    def test_sheet_conflict_does_not_overwrite_staff_data_or_repeat_email(self):
        for reads in ([{"values": [LEGACY + ["Staff notes"]]}],
                      [{"values": [LEGACY]}, {"values": [["Internal"]]}]):
            self.read.side_effect = reads
            with self.assertLogs(app.logger, level="ERROR"):
                self.assertEqual(self.client.post(PATH, json=FORM).status_code, 200)
            self.mail.assert_called_once_with(FORM)
            self.mail.reset_mock()
        self.values.update.assert_not_called()
        self.values.append.assert_not_called()

    def test_delivery_failure_does_not_acknowledge_or_duplicate_on_retry(self):
        self.mail.side_effect = RuntimeError("Delivery unavailable")
        with self.assertLogs(app.logger, level="ERROR"):
            self.assertEqual(self.client.post(PATH, json=FORM).status_code, 500)
        self.sheets.assert_not_called()
        self.mail.side_effect = None
        self.assertEqual(self.client.post(PATH, json=FORM).status_code, 200)
        self.values.append.assert_called_once()

    def test_silver_spring_trial_age_in_months(self):
        data = {"parentName": "Test", "email": "test@example.org", "childName": "Student",
                "program": "silver-spring", "ageMonths": 9}
        for change in ({"age": "2"}, {"program": "georgetown"}, {"ageMonths": "9"},
                       {"ageMonths": 5}, {"ageMonths": 37}, {"ageMonths": 9.5}):
            self.assertEqual(self.client.post("/trial-interest-email", json=data | change).status_code, 400)
        self.mail.assert_not_called()
        self.sheets.assert_not_called()
        for months in (6, 9, 24, 36):
            data["ageMonths"] = months
            self.assertEqual(self.client.post("/trial-interest-email", json=data).status_code, 200)
            self.assertEqual(self.mail.call_args.args[0]["child"]["age"], f"{months} months")
            self.assertEqual(self.row()[5:8], [f"{months} months", "", "Silver Spring"])

    def test_undated_programs_do_not_record_assessment_answers(self):
        for program in PROGRAMS.keys() - {"dc-the-yard"}:
            data = {"parentName": "Test", "email": "test@example.org", "childName": "Student",
                    "age": "8", "program": program, "chinesePlacementConsent": True,
                    "mathPlacementConsent": True, "mathInterest": "Yes"}
            self.assertEqual(self.client.post("/trial-interest-email", json=data).status_code, 200)
            sent = self.mail.call_args.args[0]
            self.assertEqual(sent["type"], "trial-interest")
            self.assertNotIn("chinesePlacementConsent", sent)
            self.assertNotIn("mathPlacementConsent", sent)
            self.assertEqual(self.row()[7:], [PROGRAMS[program], "", "To be arranged — not yet confirmed", ""])
