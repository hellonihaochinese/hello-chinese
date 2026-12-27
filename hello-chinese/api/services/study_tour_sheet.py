"""One entry per contact email in the Summer 2027 interest list."""
from hashlib import sha256

from services.sheet_append import append_once

TAB = "China Study Tour 2027"
HEADERS = ["Submitted At (UTC)", "Contact Name", "Email", "Adults", "Children", "Notes", "Language"]


def save_tour_interest(contact):
    key = "hc_tour_2027_" + sha256(contact["email"].casefold().encode()).hexdigest()
    fields = ("submittedAt", "name", "email", "adults", "children", "notes", "language")
    return append_once(tab=TAB, headers=HEADERS, values=[contact[k] for k in fields],
                       key=key, prefix="HC_TOUR_")
