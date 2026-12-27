"""Shared contact checks for enrollment, placement and trial forms."""
import re

LOCAL_PART = re.compile(r"[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+")
DOMAIN_LABEL = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?")


def checked_email(email):
    local, _, domain = email.partition("@")
    if (len(email) > 254 or not LOCAL_PART.fullmatch(local) or len(local) > 64 or local.startswith(".")
            or local.endswith(".") or ".." in local or "." not in domain
            or not all(DOMAIN_LABEL.fullmatch(label) for label in domain.split("."))):
        raise ValueError("Invalid email.")
    return email


def checked_phone(phone):
    # Undated requests allow a blank number. Validate any number provided.
    phone = phone.replace("\xa0", " ").replace("\u202f", " ").replace("\u3000", " ")
    if phone and (not re.fullmatch(r"\+?[0-9 ().-]+", phone)
                  or not 7 <= sum(c.isdigit() for c in phone) <= 15):
        raise ValueError("Invalid phone.")
    return phone
