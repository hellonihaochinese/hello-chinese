"""Exercise the shared dated and undated trial receipt with delivery mocked."""
import os
import re
import unittest
from unittest.mock import patch

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from services.email_service import send_free_trial_email
from services.trial_interest import normalize_trial_interest


def dated(**changes):
    return {
        "type": "free-trial",
        "parent": {"name": "A & B", "email": "parent@example.org", "phone": "555-0100"},
        "child": {"name": "Jo <Lee>", "age": "7", "grade": "Grade 2", "experience": "Beginner"},
        "trialPreference": "Chinese Class Trial",
        "trialDate": "2027-01-24", "trialDateLabel": "Jan 24, 2027",
        "chinesePlacementConsent": True, "mathInterest": "Yes", "mathPlacementConsent": False,
    } | changes


class FreeTrialEmailTest(unittest.TestCase):
    def receipt(self, data, program="Sunday Program · The Yard"):
        with patch.dict(os.environ, {"APP_ENV": "testing", "FRONTEND_URL": ""}), \
             patch("services.email_service.resend.Emails.send") as send:
            send_free_trial_email(data)
        send.assert_called_once()
        message = send.call_args.args[0]
        self.assertEqual(message["to"], ["parent@example.org", "hello.nihao.chinese@gmail.com"])
        self.assertEqual(message["subject"], f"Hello Chinese | {program} — Trial Request Received")
        self.assertIn(program, message["html"])
        return " ".join(re.sub(r"<[^>]+>", " ", message["html"]).split())

    def test_dated_receipt_distinguishes_placement_choices_and_escapes_text(self):
        text = self.receipt(dated(notes="<b>{{childGrade}}</b>"))
        for phrase in ("A &amp; B", "Jo &lt;Lee&gt;", "&lt;b&gt;{{childGrade}}&lt;/b&gt;",
                       "Grade level Grade 2", "Requested date Jan 24, 2027",
                       "Chinese placement consent Yes", "Math Interest Yes", "Math placement consent No",
                       "15–20 minutes", "Step-In, Step-Up, or Step-Beyond", "next 20 minutes"):
            self.assertIn(phrase, text)
        self.assertNotIn("Preference", text)
        self.assertNotIn("Tutoring", text)

    def test_math_consent_does_not_grant_chinese_consent(self):
        text = self.receipt(dated(chinesePlacementConsent=False, mathPlacementConsent=True))
        self.assertIn("Chinese placement consent No", text)
        self.assertIn("Math placement consent Yes", text)
        self.assertIn("15–20 minutes", text)
        self.assertNotIn("next 20 minutes", text)

    def test_no_interest_hides_math_consent_and_ignores_stale_answer(self):
        for stale in (None, True):
            data = dated(mathInterest="No")
            if stale is None:
                del data["mathPlacementConsent"]
            else:
                data["mathPlacementConsent"] = stale
            text = self.receipt(data)
            self.assertIn("Math Interest No", text)
            self.assertNotIn("Math placement consent", text)

    def test_non_boolean_values_never_imply_consent(self):
        for value in (None, "false", "Yes", 1):
            text = self.receipt(dated(chinesePlacementConsent=value, mathPlacementConsent=value))
            self.assertNotIn("placement consent Yes", text)
            self.assertNotIn("next 20 minutes", text)

    def test_silver_spring_receipt_includes_age_unit(self):
        text = self.receipt(normalize_trial_interest({
            "parentName": "Parent", "email": "parent@example.org",
            "childName": "Jo", "ageMonths": 8, "program": "silver-spring",
        }), "Weekend Class · Silver Spring")
        self.assertIn("Age 8 months", text)
        self.assertIn("Preference Silver Spring", text)

    def test_undated_interest_keeps_program_and_omits_yard_questions(self):
        text = self.receipt(normalize_trial_interest({
            "parentName": "Parent", "email": "parent@example.org",
            "childName": "Jo", "age": "7", "program": "online-group",
        }), "Online Class · Group Chinese")
        self.assertIn("Preference Online group Chinese", text)
        self.assertIn("To be arranged — not yet confirmed", text)
        for phrase in ("Grade level", "placement consent", "15–20 minutes", "Step-In",
                       "The Yard", "Math Interest", "Phone", "Experience"):
            self.assertNotIn(phrase, text)

    def test_trial_titles_identify_the_selected_class(self):
        for key, program in (
            ("online-private", "Online Class · One-on-One Chinese"),
            ("in-person-chinese", "In-Person Private Class · Chinese"),
            ("in-person-math", "In-Person Private Class · Math"),
            ("georgetown", "Weekend Class · Georgetown"),
            ("rockville", "Weekend Class · Rockville"),
        ):
            with self.subTest(program=key):
                self.receipt(normalize_trial_interest({
                    "parentName": "Parent", "email": "parent@example.org",
                    "childName": "Jo", "age": "7", "program": key,
                }), program)
