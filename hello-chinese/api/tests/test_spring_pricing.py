"""Regression checks for Spring 2027 pricing on the registration endpoint."""
import unittest

from services.spring_registration import DATES, EVENT_DATE, TERM, validate_registration


def enrollment(plan, n, components, level="step-in"):
    # Fixtures give the expected amount per component, independent of the API.
    rows = [
        dict(key=key, qty=qty, regular=regular, price=price, savings=regular - price)
        for key, qty, regular, price in components
    ]
    regular = sum(row["regular"] for row in rows)
    total = sum(row["price"] for row in rows)
    return {
        "sessionDates": list(DATES[-n:]), "planId": plan, "levelKey": level,
        "student": {"name": "Test Student", "dob": "2019-04-24", "grade": "Grade 2"},
        "pricing": {
            "components": rows, "sundays": n, "perSundayRate": regular // n,
            "regularTotal": regular, "total": total, "savings": regular - total,
            "savingsApplied": regular > total,
        },
    }


def household(*children):
    subtotal = sum(c["pricing"]["total"] for c in children)
    savings = sum(c["pricing"]["savings"] for c in children)
    sibling = 30 * (len(children) - 1)
    return {
        "term": TERM, "children": list(children),
        "parent": {"name": "Test Parent", "email": "parent@example.org", "phone": "2025550100"},
        "policyAcknowledged": True, "termsAccepted": True, "privacy": {"mediaConsent": False},
        "householdSubtotal": subtotal, "siblingDiscount": sibling,
        "packageSavings": savings, "householdSavings": savings + sibling,
        "householdTotal": subtotal - sibling,
        "payment": {"method": "full", "amount": subtotal - sibling},
        "eventRsvp": {"eventDate": EVENT_DATE, "attending": False, "adults": 0, "children": 0},
    }


def full_course(level="step-in"):
    return enrollment(5, 12, [("chinese", 12, 480, 440), ("tutoring", 12, 240, 200),
                              ("math", 12, 480, 440)], level)


class SpringPricingTest(unittest.TestCase):
    def validate(self, data, today="2027-01-01"):
        return validate_registration(data, today=today)

    def test_math_uses_current_school_grade_for_every_package(self):
        for child in (
            enrollment(4, 8, [("chinese", 8, 320, 320), ("math", 8, 320, 320)]),
            full_course("step-up"),
            enrollment(6, 8, [("math", 8, 320, 320)], "math"),
        ):
            data = household(child)
            for grade in ("Pre-K", "Kindergarten", "Grade 1", "Grade 2", "Grade 3",
                          "Grade 4", "Grade 5", "Grade 6+"):
                with self.subTest(plan=child["planId"], grade=grade):
                    child["student"]["grade"] = grade
                    self.validate(data)
            for student in (None, [], {}, {"grade": ""}, {"grade": "   "}, {"grade": 2},
                            {"grade": "K–1"}, {"grade": "Grade 9"}, {"grade": ["Grade 1"]}):
                with self.subTest(plan=child["planId"], student=student):
                    child["student"] = student
                    with self.assertRaisesRegex(ValueError, "grade"):
                        self.validate(data)

    def test_math_grade_does_not_override_step_beyond_time_conflict(self):
        with self.assertRaisesRegex(ValueError, "Package is not available"):
            self.validate(household(full_course("step-beyond")))

    def test_full_course_no_bonus_and_sibling_discount(self):
        single = household(full_course())
        self.assertEqual(single["householdTotal"], 1080)
        self.validate(single)
        two = household(full_course(), full_course("step-up"))
        self.assertEqual(two["householdTotal"], 2130)
        self.validate(two)
        two["payment"] = {"method": "plan", "installments": [
            {"amount": 710, "iso": d} for d in ("2027-01-24", "2027-03-07", "2027-04-11")
        ]}
        self.validate(two)

    def test_legacy_zero_fields_allowed_but_discounts_rejected(self):
        data = household(enrollment(1, 10, [("chinese", 10, 400, 360)]))
        for coupon in (None, {}, "", 0, {"code": "", "discount": 0}):
            self.validate(dict(data, coupon=coupon, consistencyBonus=0, consistencyChildren=0))
        for obsolete in ({"coupon": {"code": "RETIRED", "discount": 20}},
                         {"coupon": {"discount": 20}}, {"coupon": "RETIRED"},
                         {"consistencyBonus": 30}, {"consistencyChildren": 1}):
            with self.subTest(obsolete=obsolete), self.assertRaises(ValueError):
                self.validate(data | obsolete)

    def test_old_total_and_changed_household_fields_rejected(self):
        data = household(full_course())
        for key in ("householdSubtotal", "householdSavings", "packageSavings",
                    "householdTotal", "siblingDiscount"):
            with self.subTest(field=key), self.assertRaises(ValueError):
                self.validate(data | {key: data[key] - 30})
        with self.assertRaises(ValueError):
            self.validate(dict(data, payment={"method": "full", "amount": 1050}))

    def test_components_are_priced_per_child_and_by_hour(self):
        eight = enrollment(3, 8, [("chinese", 8, 320, 320), ("tutoring", 16, 320, 280)])
        ten = enrollment(3, 10, [("chinese", 10, 400, 360), ("tutoring", 20, 400, 300)])
        math = enrollment(6, 8, [("math", 8, 320, 320)], "math")
        data = household(eight, ten, math)
        self.assertEqual(data["householdTotal"], 1520)
        self.validate(data)
        eight["pricing"]["components"][1]["qty"] = 8
        with self.assertRaises(ValueError):
            self.validate(data)

    def test_late_registration_requires_all_dates_at_single_rates(self):
        late = enrollment(3, 6, [("chinese", 6, 240, 240), ("tutoring", 12, 240, 240)])
        self.validate(household(late, late), "2027-03-15")
        reduced = enrollment(3, 6, [("chinese", 6, 240, 240), ("tutoring", 12, 240, 200)])
        with self.assertRaises(ValueError):
            self.validate(household(reduced), "2027-03-15")
        with self.assertRaises(ValueError):
            self.validate(household(late), "2027-03-14")

    def test_payment_split_and_rounding(self):
        data = household(enrollment(1, 8, [("chinese", 8, 320, 320)]))
        def payment(*amounts):
            dates = ["2027-01-24", "2027-03-07", "2027-04-11"][-len(amounts):]
            return {"method": "plan", "installments": [
                {"amount": a, "iso": d} for a, d in zip(amounts, dates)
            ]}
        self.validate(dict(data, payment=payment(108, 106, 106)))
        self.validate(dict(data, payment=payment(160, 160)), "2027-02-01")
        for amounts in ((106, 106, 108), (100, 100, 100), (320,), (320, 0)):
            with self.subTest(amounts=amounts), self.assertRaises(ValueError):
                self.validate(dict(data, payment=payment(*amounts)))

    def test_due_dates_roll_over_and_plan_closes(self):
        def payment(dates):
            return {"method": "plan", "installments": [
                {"amount": 120, "iso": day} for day in dates
            ]}
        data = household(enrollment(1, 10, [("chinese", 10, 400, 360)]))
        stale = payment(["2027-01-24", "2027-03-07", "2027-04-11"])
        current = payment(["2027-01-31", "2027-03-07", "2027-04-11"])
        with self.assertRaisesRegex(ValueError, "installment"):
            self.validate(dict(data, payment=stale), "2027-01-25")
        self.validate(dict(data, payment=current), "2027-01-25")
        with self.assertRaisesRegex(ValueError, "installment"):
            self.validate(dict(data, payment=current), "2027-02-01")

        data = household(enrollment(1, 7, [("chinese", 7, 280, 280)]))
        late = {"method": "plan", "installments": [
            {"iso": "2027-03-14", "amount": 140}, {"iso": "2027-04-11", "amount": 140}
        ]}
        self.validate(dict(data, payment=late), "2027-03-08")
        data = household(enrollment(1, 6, [("chinese", 6, 240, 240)]))
        with self.assertRaisesRegex(ValueError, "installment"):
            self.validate(dict(data, payment=payment(["2027-03-14", "2027-04-11"])), "2027-03-15")
