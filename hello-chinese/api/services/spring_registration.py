"""Server-side Spring 2027 date, tuition and household event validation."""
from datetime import date, datetime
from zoneinfo import ZoneInfo

from services.contact import checked_email, checked_phone
from services.placement import GRADES

TERM = "Spring Term 2027"
DATES = (
    "2027-01-24", "2027-01-31", "2027-02-21", "2027-02-28",
    "2027-03-07", "2027-03-14", "2027-04-04", "2027-04-11",
    "2027-04-25", "2027-05-02", "2027-05-16", "2027-05-23",
)
EVENT_DATE = "2027-02-07"
MIN_SESSIONS = 8
PAYMENT_DUE_DATES = ("2027-01-24", "2027-03-07", "2027-04-11")

def today_et():
    return datetime.now(ZoneInfo("America/New_York")).date().isoformat()

def validate_trial_date(value, today=None):
    return isinstance(value, str) and value in DATES and value >= (today or today_et())

def _required_text(record, field):
    value = record.get(field) if isinstance(record, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"Missing or invalid {field}.")
    return value.strip()


def _validate_family(payload):
    parent = payload.get("parent")
    parent["name"] = _required_text(parent, "name")
    parent["phone"] = checked_phone(_required_text(parent, "phone"))
    parent["email"] = checked_email(_required_text(parent, "email"))
    if payload.get("termsAccepted") is not True or payload.get("policyAcknowledged") is not True:
        raise ValueError("Please confirm the terms and enrollment policy.")
    privacy = payload.get("privacy")
    if not isinstance(privacy, dict) or type(privacy.get("mediaConsent")) is not bool:
        raise ValueError("Invalid media consent choice.")


def _validate_student(student, today):
    student["name"] = _required_text(student, "name")
    student["grade"] = _required_text(student, "grade")
    dob = _required_text(student, "dob")
    try:
        born = date.fromisoformat(dob)
    except ValueError:
        raise ValueError("Invalid date of birth.") from None
    on = date.fromisoformat(today)
    age = on.year - born.year - ((on.month, on.day) < (born.month, born.day))
    if dob != born.isoformat() or not 0 <= age <= 120:
        raise ValueError("Invalid date of birth.")
    student["age"] = age


def _payment_dates(today):
    # Match paymentSchedule: move a past due date to the next Sunday in its
    # original month. Skip months without a remaining class.
    dates = []
    for due in PAYMENT_DUE_DATES:
        for day in DATES:
            if day[:7] == due[:7] and day >= max(today, due):
                dates.append(day)
                break
    return dates


def validate_registration(payload, today=None):
    """Return normalized household RSVP; ValueError for invalid requests."""
    today = today or today_et()
    if payload.get("term") != TERM:
        raise ValueError("Invalid enrollment term.")
    _validate_family(payload)
    eligible = {d for d in DATES if d >= today}
    children = payload.get("children")
    if not isinstance(children, list) or not children or not eligible:
        raise ValueError("No eligible class dates or students.")
    for child in children:
        if not isinstance(child, dict):
            raise ValueError("Invalid student.")
        dates = child.get("sessionDates")
        if (not isinstance(dates, list) or
            any(not isinstance(d, str) or d not in eligible for d in dates) or
            len(set(dates)) != len(dates) or
            not min(MIN_SESSIONS, len(eligible)) <= len(dates) <= len(DATES)):
            raise ValueError("Each student must choose at least eight eligible class dates, or all remaining dates if fewer than eight remain.")
        plan, level = child.get("planId"), child.get("levelKey")
        if type(plan) is not int or plan not in range(1, 7) or level not in ("step-in", "step-up", "step-beyond", "math"):
            raise ValueError("Invalid program or package.")
        if (level == "step-beyond" and plan in (4, 5)) or (level == "math" and plan != 6) or (level != "math" and plan == 6):
            raise ValueError("Package is not available for this program.")
        if any(kind == "math" for kind, _, _ in PLAN_COMPONENTS[plan]):
            student = child.get("student")
            if not isinstance(student, dict) or student.get("grade") not in GRADES:
                raise ValueError("Select the current school grade for each student taking math.")
        _validate_student(child.get("student"), today)
    validate_pricing(payload, children, today)
    rsvp = payload.get("eventRsvp")
    if not isinstance(rsvp, dict) or rsvp.get("eventDate") != EVENT_DATE or type(rsvp.get("attending")) is not bool:
        raise ValueError("Missing or invalid celebration RSVP.")
    attending = rsvp["attending"]
    adults, children_count = rsvp.get("adults"), rsvp.get("children")
    if any(type(n) is not int or not 0 <= n <= 9007199254740991 for n in (adults, children_count)):
        raise ValueError("Attendee counts must be nonnegative integers.")
    total = adults + children_count
    if (attending and (total == 0 or today > EVENT_DATE)) or (not attending and total != 0) or total > 9007199254740991:
        raise ValueError("Invalid celebration attendance.")
    return {"eventDate": EVENT_DATE, "attending": attending, "adults": adults,
            "children": children_count, "total": total}

# Match the per-component rates and package tiers in src/data/enrollment.js.
PLAN_COMPONENTS = {
    1: (("chinese", 1, 40),),
    2: (("chinese", 1, 40), ("tutoring", 1, 20)),
    3: (("chinese", 1, 40), ("tutoring", 2, 20)),
    4: (("chinese", 1, 40), ("math", 1, 40)),
    5: (("chinese", 1, 40), ("tutoring", 1, 20), ("math", 1, 40)),
    6: (("math", 1, 40),),
}

PACKAGE_TIERS = {
    "chinese": ((10, 360),),
    "tutoring": ((10, 160), (20, 300)),
    "math": ((10, 360),),
}
SIBLING_DISCOUNT = 30


def _component_price(kind, units, unit_price, sessions):
    # Packages depend on units of this component alone. A late enrollment
    # below eight Sundays pays single rates even for ten or more tutoring hours.
    if sessions < MIN_SESSIONS:
        return units * unit_price
    costs = [0]
    for count in range(1, units + 1):
        best = costs[-1] + unit_price
        for size, price in PACKAGE_TIERS[kind]:
            if count >= size:
                best = min(best, costs[count - size] + price)
        costs.append(best)
    return costs[units]


def _matches(row, **expected):
    # JSON booleans must not count as dollar amounts or quantities.
    return isinstance(row, dict) and all(
        type(row.get(key)) is type(value) and row[key] == value
        for key, value in expected.items()
    )


def _validate_child_price(child):
    n = len(child["sessionDates"])
    components = PLAN_COMPONENTS[child["planId"]]
    quote = child.get("pricing")
    rows = quote.get("components") if isinstance(quote, dict) else None
    if not isinstance(rows, list) or len(rows) != len(components):
        raise ValueError("Invalid tuition breakdown.")
    rate = total = 0
    for row, (kind, weekly_qty, unit_price) in zip(rows, components):
        units = weekly_qty * n
        regular = units * unit_price
        price = _component_price(kind, units, unit_price, n)
        if not _matches(row, key=kind, qty=units, regular=regular, price=price,
                        savings=regular - price):
            raise ValueError("Incorrect tuition component.")
        rate += weekly_qty * unit_price
        total += price
    savings = rate * n - total
    if not _matches(quote, sundays=n, perSundayRate=rate, regularTotal=rate * n,
                    total=total, savings=savings, savingsApplied=savings > 0):
        raise ValueError("Incorrect student tuition.")
    return total, savings


def validate_pricing(payload, children, today):
    # Older clients may still send empty fields for the retired discounts.
    coupon = payload.get("coupon")
    if isinstance(coupon, dict):
        coupon = coupon.get("code") or coupon.get("discount")
    if coupon not in (None, "", 0) or any(
        payload.get(key) not in (None, "", 0)
        for key in ("consistencyBonus", "consistencyChildren")
    ):
        raise ValueError("These discounts are no longer available. Refresh and try again.")

    subtotal = package_savings = 0
    for child in children:
        price, savings = _validate_child_price(child)
        subtotal += price
        package_savings += savings
    sibling = SIBLING_DISCOUNT * (len(children) - 1)
    total = subtotal - sibling
    if not _matches(payload, householdSubtotal=subtotal, siblingDiscount=sibling,
                    packageSavings=package_savings, householdTotal=total,
                    householdSavings=package_savings + sibling):
        raise ValueError("Incorrect household tuition.")
    if "standardTuition" in payload and not _matches(
        payload, standardTuition=subtotal + package_savings
    ):
        raise ValueError("Incorrect standard tuition.")

    payment = payload.get("payment")
    if not isinstance(payment, dict):
        raise ValueError("Invalid payment selection.")
    if payment.get("method") == "full":
        if payment.get("installments") or not _matches(payment, amount=total):
            raise ValueError("Incorrect payment amount.")
    elif payment.get("method") == "plan":
        rows = payment.get("installments")
        dates = _payment_dates(today)
        if not isinstance(rows, list) or len(dates) < 2 or len(rows) != len(dates):
            raise ValueError("Invalid installment count.")
        # paymentSchedule puts any rounding remainder in the first installment.
        base, remainder = divmod(total, len(rows))
        for index, row in enumerate(rows):
            if not _matches(row, iso=dates[index], amount=base + (remainder if index == 0 else 0)):
                raise ValueError("Incorrect installment date or amount.")
            # The receipt and spreadsheet must both use the checked date.
            due = date.fromisoformat(dates[index])
            row["due"] = (f"{due.month}月{due.day}日" if payload.get("language") == "zh"
                          else f"{due:%b} {due.day}")
    else:
        raise ValueError("Invalid payment selection.")
