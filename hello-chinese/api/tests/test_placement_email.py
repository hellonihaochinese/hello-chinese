"""Verify the two placement emails without contacting Resend."""
import os
import unittest
from unittest.mock import patch

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from services.placement_email import send_placement_confirmation, send_placement_notification


INBOX = "hello.nihao.chinese@gmail.com"
PARENT = "parent@example.org"


def registration(**changes):
    return {
        "submittedAt": "2026-12-24T15:00:00+00:00", "language": "en",
        "date": "2027-01-10", "slot": "10:00", "parentName": "A & B",
        "email": PARENT, "childName": "Jo <Lee>", "age": 7.5,
        "familyType": "new", "school": "School <One>", "grade": "Grade 2",
        "studiedChinese": True, "chineseYears": "1-2", "math": True,
        "mathGrade": "Grade 3",
    } | changes


class PlacementEmailTest(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, {"APP_ENV": "testing", "FRONTEND_URL": ""}))
        self.send = self.enterContext(patch("resend.Emails.send"))

    def test_parent_and_staff_receive_separate_messages(self):
        data = registration()
        send_placement_confirmation(data)
        send_placement_notification(data)
        confirmation, notice = (call.args[0] for call in self.send.call_args_list)
        self.assertEqual(confirmation["to"], [PARENT])
        self.assertEqual(confirmation["reply_to"], [INBOX])
        self.assertEqual(confirmation["subject"], "Hello Chinese | Spring Placement Day · Sun, Jan 10 at 10:00 AM — Confirmed")
        self.assertEqual(notice["to"], [INBOX])
        self.assertTrue(notice["subject"].startswith("[Staff] Hello Chinese | Spring Placement Day"))
        self.assertIn("New RSVP", notice["subject"])
        self.assertIn("Spring Placement Day confirmed", notice["text"])
        self.assertEqual(notice["reply_to"], [PARENT])
        for message in (confirmation, notice):
            self.assertIn("Jo &lt;Lee&gt;", message["html"])
            self.assertIn("A &amp; B", message["html"])
            self.assertNotIn("Jo", message["subject"])
            for part in ("text", "html"):
                self.assertNotIn("Language", message[part])
                self.assertNotIn("English", message[part])
                self.assertNotIn(data["submittedAt"], message[part])
            self.assertIn("10:00–11:00 AM ET", message["text"])
        for detail in ("Sunday, January 10, 2027", "The Yard · Eastern Market",
                       "700 Pennsylvania Ave. SE, Washington, DC 20003", "Chinese and math",
                       "10 minutes early", "9:50 AM", "reschedule or cancel", "Hello Chinese 你好中文"):
            self.assertIn(detail, confirmation["html"])
        for detail in ("School &lt;One&gt;", "7.5", "Grade 2", "Grade 3", "1–2 years",
                       PARENT, "December 24, 2026 at 10:00 AM EST", "New to Hello Chinese"):
            self.assertIn(detail, notice["html"])
            self.assertNotIn(detail, confirmation["html"])

    def test_returning_family_in_chinese_without_math(self):
        data = registration(language="zh", date="2027-01-17", slot="09:00",
                            familyType="returning", program="Step-In", math=False)
        send_placement_confirmation(data)
        send_placement_notification(data)
        confirmation, notice = (call.args[0] for call in self.send.call_args_list)
        for detail in ("1 月 17 日（周日）", "09:00–10:00", "8:50", "仅中文", "改期", "回复"):
            self.assertIn(detail, confirmation["text"])
        for detail in ("Returning Family", "Step-In", "9:00–10:00 AM", "Math placement — No"):
            self.assertIn(detail, notice["text"])
        for detail in ("Current school", "Years of Chinese", "Math grade", "Grade 3", "Language"):
            self.assertNotIn(detail, notice["text"])

    def test_noon_and_conditional_fields(self):
        data = registration(slot="11:00", studiedChinese=False, math=False)
        send_placement_confirmation(data)
        send_placement_notification(data)
        confirmation, notice = (call.args[0] for call in self.send.call_args_list)
        self.assertIn("11:00 AM–12:00 PM ET", confirmation["text"])
        self.assertIn("Chinese only", confirmation["text"])
        self.assertIn("Studied Chinese — No", notice["text"])
        self.assertNotIn("Years of Chinese", notice["text"])

    def test_staging_gates_and_redirects_both_messages(self):
        with patch.dict(os.environ, {"APP_ENV": "staging", "STAGING_EMAIL_ENABLED": "true",
                                    "STAGING_TEST_EMAIL": PARENT, "STAGING_TEST_SHEET_ID": "sheet",
                                    "SHEET_ID": "sheet"}):
            for sender in (send_placement_confirmation, send_placement_notification):
                with self.assertRaises(RuntimeError):
                    sender(registration(email="someone-else@example.org"))
                sender(registration())
        self.assertEqual(self.send.call_count, 2)
        for call in self.send.call_args_list:
            message = call.args[0]
            self.assertEqual(message["to"], [PARENT])
            self.assertEqual(message["reply_to"], [PARENT])
            self.assertTrue(message["subject"].startswith("[STAGING TEST] "))

    def test_delivery_error_propagates_without_logging_recipient(self):
        self.send.side_effect = RuntimeError("Resend unavailable")
        for sender in (send_placement_confirmation, send_placement_notification):
            with self.assertNoLogs(), self.assertRaises(RuntimeError):
                sender(registration())
