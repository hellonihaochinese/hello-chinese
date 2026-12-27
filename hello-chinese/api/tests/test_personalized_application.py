"""Exercise class applications end to end with both providers stubbed."""
import os
import unittest
from unittest.mock import patch
from uuid import uuid4

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from api import app

from services import campus_application
from services.email_service import NOTIFY
from services.personalized_application import HEADERS, TAB

ENDPOINT = "/personalized-application"
FORM = {
    "requestId": str(uuid4()), "parentName": "Test Parent", "email": "parent+class@example.org",
    "studentName": "Test Student", "age": 7, "course": "group", "plan": "package",
    "payment": "installments", "day": "bothDays", "lang": "en",
}


def status(*markers, tab=TAB):
    return {"sheets": [{"properties": {"title": tab, "sheetId": 9}}], "namedRanges": list(markers)}


class ApplicationFixture(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.enterContext(patch.dict(os.environ, {
            "APP_ENV": "testing", "FRONTEND_URL": "", "SHEET_ID": "sandbox",
        }))
        self.enterContext(patch("services.sheets_service.SHEET_ID", "sandbox"))
        self.provider = self.enterContext(patch("services.sheets_service._sheets"))
        sheet = self.provider.return_value
        self.lookup = sheet.get.return_value.execute
        self.lookup.return_value = status()
        self.headers = sheet.values.return_value.get.return_value.execute
        self.headers.return_value = {"values": [HEADERS + ["Staff comments"]]}
        self.batch = sheet.batchUpdate
        self.send = self.enterContext(patch("services.application.resend.Emails.send"))
        self.trial = self.enterContext(patch("api.append_free_trial"))
        self.addCleanup(self.trial.assert_not_called)
        self.trial_mail = self.enterContext(patch("api.send_free_trial_email"))
        self.addCleanup(self.trial_mail.assert_not_called)

    def requests(self):
        return self.batch.call_args.kwargs["body"]["requests"]

    def row(self):
        cells = self.requests()[-1]["appendCells"]["rows"][0]["values"]
        return [c["userEnteredValue"] for c in cells]


class PersonalizedApplicationTests(ApplicationFixture):
    def post(self, **changes):
        return self.client.post(ENDPOINT, json=FORM | changes)

    def test_new_sheet_values_and_notifications(self):
        self.lookup.return_value = {"sheets": []}
        self.headers.return_value = {}
        self.batch.return_value.execute.return_value = {
            "replies": [{"addSheet": {"properties": {"sheetId": 9}}}],
        }
        response = self.post(parentName=" 家长 ", studentName="=1+1", age=6.5, lang="zh")
        self.assertEqual(response.json, {"success": True})
        self.assertEqual(self.batch.call_args_list[0].kwargs["body"]["requests"][0]["addSheet"]
                         ["properties"]["title"], "Personalized Applications")
        marker, header, row = self.requests()
        self.assertIn("addNamedRange", marker)
        self.assertIn("updateCells", header)
        self.assertEqual(row["appendCells"]["sheetId"], 9)
        self.assertTrue(self.row()[0]["stringValue"].endswith("+00:00"))
        self.assertEqual(self.row()[1:], [
            {"stringValue": "家长"}, {"stringValue": FORM["email"]},
            {"stringValue": "=1+1"}, {"numberValue": 6.5}, {"stringValue": "Online Group Chinese"},
            {"numberValue": 10}, {"numberValue": 350}, {"stringValue": "2 payments of $175"},
            {"stringValue": "Tuesday and Thursday at 6:30 PM ET"}, {"stringValue": "zh"},
            {"stringValue": FORM["requestId"]},
        ])
        family, team = (c.args[0] for c in self.send.call_args_list)
        self.assertEqual((family["to"], family["reply_to"]), ([FORM["email"]], [NOTIFY]))
        self.assertEqual((team["to"], team["reply_to"]), ([NOTIFY], [FORM["email"]]))
        self.assertIn("报名申请", family["subject"])
        self.assertIn("未扣款", family["text"])
        self.assertIn("$350", family["text"])
        self.assertIn(FORM["requestId"], team["text"])
        self.assertNotIn("=1+1", str([family, team]))

    def test_prices_and_plans_come_from_server(self):
        for course, single, package in (
            ("group", 40, 350), ("onlineIndividual", 60, 550), ("chinese", 80, 720), ("math", 80, 720),
        ):
            for plan, payment, total in (
                ("single", "full", single), ("package", "full", package),
                ("package", "installments", package),
            ):
                with self.subTest(course=course, plan=plan, payment=payment):
                    response = self.post(course=course, day="thursday" if course == "group" else "",
                                         plan=plan, payment=payment, requestId=str(uuid4()))
                    self.assertEqual(response.json, {"success": True})
                    self.assertEqual(self.row()[7], {"numberValue": total})
                    self.assertEqual(self.row()[8]["stringValue"], "Pay in full" if payment == "full"
                                     else f"2 payments of ${total // 2}")
                    self.assertEqual(self.row()[9]["stringValue"], "Thursday at 6:30 PM ET" if
                                     course == "group" else "To be arranged")
                    self.assertIn("No payment was taken", self.send.call_args_list[-2].args[0]["text"])

    def test_invalid_payload_does_not_contact_providers(self):
        bad_inputs = [
            {"requestId": "bad"}, {"requestId": "00000000-0000-0000-0000-000000000000"},
            {"parentName": ""}, {"studentName": " "}, {"parentName": "a" * 101}, {"age": False},
            {"age": 0}, {"age": 19}, {"age": "5"}, {"lang": []}, {"lang": "fr"},
            {"email": "parent@org"}, {"email": "someone@example.org\nbcc:other@example.org"},
            {"course": "trial"}, {"plan": "free"}, {"payment": "pending"}, {"plan": "single"},
            {"day": "monday"}, {"day": ""}, {"course": "onlineIndividual"},
            {"tuition": 1}, {"studentName": "test\nname"}, {"payment": None},
        ]
        for changes in bad_inputs:
            with self.subTest(changes=changes):
                self.assertEqual(self.post(**changes).status_code, 400)
        for missing in FORM:
            response = self.client.post(ENDPOINT, json={k: v for k, v in FORM.items() if k != missing})
            self.assertEqual(response.status_code, 400)
        self.assertEqual(self.client.post(ENDPOINT, json=[]).status_code, 400)
        self.assertEqual(self.post(studentName="x" * 17000).status_code, 413)
        self.provider.assert_not_called()
        self.send.assert_not_called()

    def test_retries_conflicts_and_siblings(self):
        self.assertEqual(self.post().status_code, 200)
        marker = self.requests()[0]["addNamedRange"]["namedRange"]
        self.lookup.return_value = status(marker)
        self.assertEqual(self.post().json, {"success": True})
        self.assertEqual(self.post(studentName="Another child").status_code, 409)
        self.batch.assert_called_once()
        self.assertEqual(self.send.call_count, 2)
        self.assertEqual(self.post(studentName="Another child", requestId=str(uuid4())).status_code, 200)
        self.assertEqual(self.batch.call_count, 2)
        self.assertEqual(self.send.call_count, 4)

    def test_concurrent_retry_and_timeout(self):
        self.batch.return_value.execute.side_effect = TimeoutError()
        for ours in (False, True):
            def after_write():
                marker = self.requests()[0]["addNamedRange"]["namedRange"].copy()
                if not ours:
                    marker["name"] += "_other_worker"
                return status(marker)
            states = iter([status, after_write])
            self.lookup.side_effect = lambda: next(states)()
            self.assertEqual(self.post().json, {"success": True})
            self.assertEqual(self.send.call_count, 2 if ours else 0)

    def test_only_test_inbox_and_workbook_in_staging(self):
        with patch.dict(os.environ, {
            "APP_ENV": "staging", "STAGING_EMAIL_ENABLED": "true",
            "STAGING_TEST_SHEET_ID": "sandbox", "STAGING_TEST_EMAIL": FORM["email"],
        }):
            with self.assertLogs("api", level="ERROR"):
                self.assertEqual(self.post(email="other@example.org").status_code, 503)
                with patch.dict(os.environ, {"STAGING_EMAIL_ENABLED": "false"}):
                    self.assertEqual(self.post().status_code, 503)
                with patch.dict(os.environ, {"STAGING_TEST_SHEET_ID": "wrong"}):
                    self.assertEqual(self.post().status_code, 503)
            self.provider.assert_not_called()
            self.send.assert_not_called()
            self.assertEqual(self.post().json, {"success": True})
            self.assertEqual(self.send.call_count, 2)
            for call in self.send.call_args_list:
                msg = call.args[0]
                self.assertEqual(msg["to"], [FORM["email"]])
                self.assertEqual(msg["reply_to"], [FORM["email"]])
                self.assertTrue(msg["subject"].startswith("[STAGING TEST] "))

    def test_storage_required_and_mail_failures_do_not_lose_applications(self):
        with self.assertLogs("api", level="ERROR") as logs:
            self.headers.return_value = {"values": [["Unrelated"]]}
            self.assertEqual(self.post().status_code, 503)
            self.batch.assert_not_called()
            self.headers.return_value = {"values": [HEADERS]}
            self.batch.return_value.execute.side_effect = RuntimeError(FORM["email"])
            self.assertEqual(self.post().status_code, 503)
            self.send.assert_not_called()
            self.batch.return_value.execute.side_effect = None
            self.send.side_effect = [RuntimeError(FORM["email"]), {}, {}, RuntimeError()]
            self.assertEqual(self.post().json, {"success": True})
            self.assertEqual(self.post(requestId=str(uuid4())).json, {"success": True})
            self.assertEqual(self.send.call_count, 4)
        self.assertNotIn(FORM["email"], str(logs.output))


class CampusApplicationTests(ApplicationFixture):
    def setUp(self):
        super().setUp()
        self.lookup.return_value = status(tab=campus_application.TAB)
        self.headers.return_value = {"values": [campus_application.HEADERS]}
        self.form = {k: FORM[k] for k in ("requestId", "parentName", "email", "studentName", "age", "lang")}
        self.form["campus"] = "georgetown"

    def post(self, **changes):
        return self.client.post("/campus-application", json=self.form | changes)

    def test_campus_tab_submission_and_receipts(self):
        self.lookup.return_value = status()  # Only the personalized tab exists.
        self.headers.return_value = {}
        self.batch.return_value.execute.return_value = {
            "replies": [{"addSheet": {"properties": {"sheetId": 8}}}],
        }
        self.assertEqual(self.post().json, {"success": True})
        creation = self.batch.call_args_list[0].kwargs["body"]["requests"][0]
        self.assertEqual(creation["addSheet"]["properties"]["title"], "Campus Applications")
        self.assertEqual(self.requests()[-1]["appendCells"]["sheetId"], 8)
        self.assertEqual([next(iter(c.values())) for c in self.row()[1:]], [
            FORM["parentName"], FORM["email"], FORM["studentName"], FORM["age"],
            "Georgetown, Washington DC", "en", FORM["requestId"],
        ])
        parent, team = [c.args[0] for c in self.send.call_args_list]
        self.assertEqual((parent["to"], parent["reply_to"]), ([FORM["email"]], [NOTIFY]))
        self.assertEqual((team["to"], team["reply_to"]), ([NOTIFY], [FORM["email"]]))
        self.assertIn("confirm availability and class details", parent["text"])
        self.assertIn("no seat has been reserved", parent["text"])
        self.assertIn("Campus Applications", team["text"])
        self.assertIn(FORM["requestId"], team["text"])
        for message in (parent, team):
            self.assertIn("Georgetown", message["subject"])
            self.assertNotIn("dates and tuition", message["text"])
            self.assertNotIn(FORM["studentName"], str(message))

    def test_silver_spring_age_column_includes_months_and_receipts_confirm_availability(self):
        del self.form["age"]
        for months, lang in ((6, "zh"), (11, "en"), (36, "zh")):
            response = self.post(campus="silver-spring", ageMonths=months, lang=lang, requestId=str(uuid4()))
            self.assertEqual(response.json, {"success": True})
            self.assertEqual(self.row()[4:6], [
                {"stringValue": f"{months} months"}, {"stringValue": "Silver Spring, MD"},
            ])
            parent, team = [c.args[0]["text"] for c in self.send.call_args_list[-2:]]
            self.assertIn("确认名额和上课安排" if lang == "zh" else "confirm availability", parent)
            self.assertIn("不预留名额" if lang == "zh" else "no seat has been reserved", parent)
            self.assertIn("confirm availability", team)
            self.assertNotRegex(parent + team, r"dates and tuition|日期和学费")

    def test_months_are_exclusive_to_silver_spring_and_cannot_mix_with_years(self):
        self.assertEqual(self.post(campus="silver-spring", ageMonths=9).status_code, 400)
        del self.form["age"]
        for campus in ("georgetown", "rockville"):
            self.assertEqual(self.post(campus=campus, ageMonths=9).status_code, 400)
        for value in (None, True, "9", 6.5, 5, 37):
            self.assertEqual(self.post(campus="silver-spring", ageMonths=value).status_code, 400)
        self.assertEqual(self.post(campus="silver-spring").status_code, 400)
        self.provider.assert_not_called()
        self.send.assert_not_called()

    def test_retry_conflict_and_new_campus(self):
        self.assertEqual(self.post(campus="rockville", lang="zh").json, {"success": True})
        marker = self.requests()[0]["addNamedRange"]["namedRange"]
        self.lookup.return_value = status(marker, tab=campus_application.TAB)
        self.assertEqual(self.post(campus="rockville", lang="zh").json, {"success": True})
        self.assertEqual(self.post(campus="silver-spring").status_code, 409)
        self.batch.assert_called_once()
        self.assertEqual(self.send.call_count, 2)
        self.assertIn("Rockville Town Center, MD", self.send.call_args_list[0].args[0]["text"])
        self.assertIn("课程日期和学费确定后", self.send.call_args_list[0].args[0]["text"])
        self.assertIn("不预留名额", self.send.call_args_list[0].args[0]["text"])
        self.assertEqual(self.post(campus="silver-spring", requestId=str(uuid4())).status_code, 200)
        self.assertEqual(self.row()[5], {"stringValue": "Silver Spring, MD"})

    def test_invalid_or_other_program(self):
        for changes in [{"campus": bad} for bad in ("", "dc-the-yard", "online-group", [], None)] + [
                {"email": "invalid"}, {"course": "group"}, {"plan": "single"}, {"tuition": 99}]:
            self.assertEqual(self.post(**changes).status_code, 400)
        self.assertEqual(self.client.post(ENDPOINT, json=self.form).status_code, 400)
        self.assertEqual(self.client.post("/campus-application", json=FORM).status_code, 400)
        self.provider.assert_not_called()
        self.send.assert_not_called()

    def test_staging_and_failed_save(self):
        with patch.dict(os.environ, {
            "APP_ENV": "staging", "STAGING_EMAIL_ENABLED": "true",
            "STAGING_TEST_SHEET_ID": "sandbox", "STAGING_TEST_EMAIL": FORM["email"],
        }):
            with self.assertLogs("api", level="ERROR"):
                self.assertEqual(self.post(email="different@example.org").status_code, 503)
                self.provider.assert_not_called()
                self.batch.return_value.execute.side_effect = RuntimeError()
                self.assertEqual(self.post().status_code, 503)
                self.send.assert_not_called()
            self.batch.return_value.execute.side_effect = None
            self.assertEqual(self.post().json, {"success": True})
            self.assertEqual(self.send.call_count, 2)
            for call in self.send.call_args_list:
                self.assertEqual(call.args[0]["to"], [FORM["email"]])
                self.assertEqual(call.args[0]["reply_to"], [FORM["email"]])
