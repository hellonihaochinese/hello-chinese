"""One entry per contact email in the Summer 2027 interest list."""
from hashlib import sha256

from services.sheet_append import append_once

TAB = "China Study Tour 2027 Families"
HEADERS = [
    "Submitted At (UTC)", "Parent Name", "Email", "Phone", "Adults", "Children",
    "Total Travelers", "Child Details", "Notes", "Language",
]


def save_tour_interest(contact):
    # Families from the original interest list can submit the expanded form once.
    key = "hc_tour_family_2027_" + sha256(contact["email"].casefold().encode()).hexdigest()
    details = "\n".join(
        f'{i}. {child["name"]} · Age {child["age"]} · {child["grade"]} · {child["school"]}'
        for i, child in enumerate(contact["childDetails"], 1)
    )
    values = [
        contact["submittedAt"], contact["name"], contact["email"], contact["phone"],
        contact["adults"], contact["children"], contact["total"], details,
        contact["notes"], contact["language"],
    ]
    return append_once(tab=TAB, headers=HEADERS, values=values, key=key, prefix="HC_TOUR_FAMILY_")
