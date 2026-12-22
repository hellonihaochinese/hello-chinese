"""Server-side Spring 2027 date and household event validation."""
from datetime import datetime
from zoneinfo import ZoneInfo

TERM = "Spring Term 2027"
DATES = (
    "2027-01-24", "2027-01-31", "2027-02-21", "2027-02-28",
    "2027-03-07", "2027-03-14", "2027-04-04", "2027-04-11",
    "2027-04-25", "2027-05-02", "2027-05-16", "2027-05-23",
)
EVENT_DATE = "2027-02-07"
MIN_SESSIONS = 8

def today_et():
    return datetime.now(ZoneInfo("America/New_York")).date().isoformat()

def validate_trial_date(value, today=None):
    return isinstance(value, str) and value in DATES and value >= (today or today_et())

def validate_registration(payload, today=None):
    """Return normalized household RSVP; ValueError for invalid requests."""
    today = today or today_et()
    if payload.get("term") != TERM:
        raise ValueError("Invalid enrollment term.")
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
    validate_late_pricing(payload, children)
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

# Keep the late-registration pricing rule on the server too. A request cannot
# bypass it by changing the quote or coupon fields in the browser.
PLAN_COMPONENTS = {
    1: (("chinese", 1, 40),),
    2: (("chinese", 1, 40), ("tutoring", 1, 20)),
    3: (("chinese", 1, 40), ("tutoring", 2, 20)),
    4: (("chinese", 1, 40), ("math", 1, 40)),
    5: (("chinese", 1, 40), ("tutoring", 1, 20), ("math", 1, 40)),
    6: (("math", 1, 40),),
}

def validate_late_pricing(payload, children):
    if all(len(c["sessionDates"]) >= MIN_SESSIONS for c in children):
        return
    # A valid late-term enrollment has fewer than eight eligible dates globally,
    # so every child has to register for all remaining dates.
    if payload.get("coupon") is not None:
        raise ValueError("Coupon codes are not available for late registration.")
    subtotal = 0
    for child in children:
        n = len(child["sessionDates"])
        components = PLAN_COMPONENTS[child["planId"]]
        rate = sum(qty * unit_price for _, qty, unit_price in components)
        expected = rate * n
        quote = child.get("pricing")
        if not isinstance(quote, dict) or any(quote.get(k) != v for k, v in {
            "sundays": n, "perSundayRate": rate, "regularTotal": expected,
            "total": expected, "savings": 0, "savingsApplied": False,
        }.items()):
            raise ValueError("Late registration must use standard tuition rates.")
        rows = quote.get("components")
        if not isinstance(rows, list) or len(rows) != len(components):
            raise ValueError("Invalid tuition breakdown.")
        for row, (kind, qty, unit_price) in zip(rows, components):
            if not isinstance(row, dict) or any(row.get(k) != v for k, v in {
                "key": kind, "qty": qty*n, "regular": qty*n*unit_price,
                "price": qty*n*unit_price, "savings": 0,
            }.items()):
                raise ValueError("Invalid late registration tuition breakdown.")
        subtotal += expected
    sibling = 30 * (len(children) - 1)
    total = subtotal - sibling
    for k, expected in {
        "householdSubtotal": subtotal, "siblingDiscount": sibling,
        "consistencyBonus": 0, "consistencyChildren": 0, "packageSavings": 0,
        "householdTotal": total, "householdSavings": sibling,
    }.items():
        if payload.get(k) != expected:
            raise ValueError("Incorrect late registration household total.")
    payment = payload.get("payment")
    if not isinstance(payment, dict):
        raise ValueError("Invalid payment selection.")
    if payment.get("method") == "full":
        if payment.get("amount") != total:
            raise ValueError("Incorrect payment amount.")
    elif payment.get("method") == "plan":
        rows = payment.get("installments")
        if (not isinstance(rows, list) or len(rows) < 2 or
                any(not isinstance(r, dict) or type(r.get("amount")) is not int or
                    r["amount"] < 0 for r in rows) or
                sum(r["amount"] for r in rows) != total):
            raise ValueError("Incorrect installment amounts.")
    else:
        raise ValueError("Invalid payment selection.")
