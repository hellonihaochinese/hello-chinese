"""Verify inbox topics, templates, staff routing and family privacy together."""
import os
import unittest
from unittest.mock import patch

with patch.dict(os.environ, {"RESEND_API_KEY": "example"}):
    from services import personalized_application as classes, campus_application, testing_inquiry
    from services.email_service import LOGO_URL, NOTIFY


class ReceiptTopicTest(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, {"APP_ENV": "testing", "FRONTEND_URL": ""}))
        self.send = self.enterContext(patch("resend.Emails.send"))

    def pair(self, service, topic, **details):
        data = {"email": "parent@example.org", "lang": "en", "requestId": "private-reference",
                "studentName": "Private name", **details}
        for internal in (False, True):
            service.send_application_email(data, internal=internal)
            msg = self.send.call_args.args[0]
            self.assertEqual(msg["to"], [NOTIFY if internal else data["email"]])
            self.assertEqual(msg["reply_to"], [data["email"] if internal else NOTIFY])
            self.assertEqual(msg["subject"].startswith("[Staff] "), internal)
            self.assertIn(topic, msg["subject"])
            self.assertNotIn("Private name", str(msg))
            self.assertNotIn("Sunday Program", str(msg))
            self.assertIn(f'src="{LOGO_URL}"', msg["html"])
            self.assertIn('<th scope="row"', msg["html"])
            self.assertIn('class="hc-program"', msg["html"])
            for part in ("text", "html"):
                self.assertEqual(data["requestId"] in msg[part], internal)
                self.assertEqual(service.TAB in msg[part], internal)

    def test_courses_identify_subject_and_mode_for_both_recipients(self):
        for course, name in (
            ("group", "Online Class · Group Chinese"),
            ("onlineIndividual", "Online Class · One-on-One Chinese"),
            ("chinese", "In-Person Private Class · Chinese"),
            ("math", "In-Person Private Class · Math"),
        ):
            with self.subTest(course=course):
                self.pair(classes, name, course=course, day="tuesday" if course == "group" else "",
                          payment="full", sessions=10, tuition=classes.TUITION[course]["package"])

    def test_exam_specific_or_undecided(self):
        for exam, label in (("hsk", "HSK"), ("yct", "YCT"), ("unsure", "YCT & HSK")):
            with self.subTest(exam=exam):
                self.pair(testing_inquiry, f"| {label} — ", exam=exam, level="unsure", placement="yes")
                for call in self.send.call_args_list[-2:]:
                    self.assertNotIn("$", call.args[0]["html"])

    def test_weekend_campus_in_subject(self):
        for campus, label in campus_application.CAMPUSES.items():
            with self.subTest(campus=campus):
                self.pair(campus_application, "Weekend Classes · " + label.split(",")[0], campus=campus)

    def test_chinese_family_and_english_team(self):
        data = dict(course="math", day="", payment="installments", sessions=10, tuition=720,
                    lang="zh", email="family@example.org", requestId="req")
        classes.send_application_email(data, internal=False)
        classes.send_application_email(data, internal=True)
        family, team = [call.args[0] for call in self.send.call_args_list]
        self.assertIn("线下一对一课程 · 数学课", family["subject"])
        self.assertIn("分两期，每期 $360", family["html"])
        self.assertIn("In-Person Private Class · Math", team["subject"])
        self.assertIn("2 payments of $360", team["html"])
