"""Regression checks for links, local dates and names in rendered receipts."""
import os
import unittest
from unittest.mock import patch

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from services import email_service as mail


class ReceiptDisplayTest(unittest.TestCase):
    def test_clock_uses_washington_time_in_both_seasons(self):
        self.assertEqual(mail._format_timestamp("2026-12-27T15:00:00.000Z"),
                         "December 27, 2026 at 10:00 AM EST")
        self.assertEqual(mail._format_timestamp("2027-04-12T01:30:00+00:00"),
                         "April 11, 2027 at 09:30 PM EDT")

    def test_sunday_display_keeps_names_and_full_schedule(self):
        payload = {
            "parent": {"name": "A & B", "email": "family@example.org"},
            "children": [{
                "student": {"name": "Jo <Li> {{parentEmail}}"},
                "schedule": [{"time": "9–10", "label": "Chinese Class"},
                             {"label": "Math & Arts"}],
            }],
            "payment": {"method": "full", "amount": 360},
            "packageSavings": 40, "siblingDiscount": 0,
            "householdSubtotal": 360, "householdTotal": 360,
        }
        with patch.object(mail, "send_email") as sender:
            mail.send_sunday_program_email(payload)
        html = sender.call_args.args[1]
        self.assertIn("Jo &lt;Li&gt; {{parentEmail}}", html)
        self.assertIn("A &amp; B", html)
        self.assertIn("9–10 &mdash; Chinese Class<br>Math &amp; Arts", html)

    def test_trial_experience_is_readable(self):
        with patch.object(mail, "send_email") as sender:
            mail.send_free_trial_email({"type": "free-trial", "child": {"experience": "lt1"}})
        self.assertIn("Less than 1 year", sender.call_args.args[1])

    def test_subjects_use_only_known_program_names(self):
        for send, data, expected in (
            (mail.send_private_lessons_email, {"lessonType": "Standalone One-on-One Chinese"},
             "In-Person Private Class · Chinese"),
            (mail.send_saturday_interest_email, {"programInterest": "English-Led Math Enrichment"},
             "Saturday Math Enrichment"),
            (mail.send_saturday_interest_email, {"programInterest": "Jo\nSmith"}, "Saturday Classes"),
            (mail.send_private_lessons_email, {"lessonType": "Jo\nSmith"}, "In-Person Private Class"),
            (mail.send_free_trial_email, {"trialPreference": "Jo\nSmith"}, "Free Trial"),
        ):
            with self.subTest(data=data), patch.object(mail, "send_email") as sender:
                send(data)
                subject = sender.call_args.args[2]
                self.assertTrue(subject.startswith(f"Hello Chinese | {expected} — "))
                self.assertNotIn("Jo", subject)
                self.assertNotIn("\n", subject)

    def test_program_and_logo_links_are_absolute(self):
        for send in (mail.send_free_trial_email, mail.send_saturday_interest_email,
                     mail.send_private_lessons_email):
            with self.subTest(send=send.__name__), patch.object(mail, "send_email") as sender:
                send({"email": "family@example.org", "parentName": "Jo & Kai"})
                html = sender.call_args.args[1]
                self.assertNotIn("hellochinese.com", html)
                self.assertIn(f'src="{mail.LOGO_URL}"', html)
                if send != mail.send_saturday_interest_email:
                    self.assertIn('href="https://hellochinese.info/programs"', html)
