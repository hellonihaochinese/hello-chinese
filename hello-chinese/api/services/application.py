"""Shared validation, storage and delivery for class applications."""
from datetime import datetime, timezone
from hashlib import sha256
from html import escape
import json
import re
from uuid import UUID

import resend

from services.email_service import _email_delivery
from services.sheet_append import append_once

CONTACT_FIELDS = {"parentName", "email", "studentName", "age", "lang", "requestId"}
CONTACT_HEADERS = ["Submitted At (UTC)", "Parent Name", "Parent Email", "Student Name", "Age"]


def normalize_contact(body, fields):
    if not isinstance(body, dict) or body.keys() != fields:
        raise ValueError("Invalid application fields.")
    if not all(isinstance(body[k], str) for k in fields - {"age"}):
        raise ValueError("Invalid field type.")
    data = body.copy()
    request_id = UUID(data["requestId"])
    if request_id.version != 4 or str(request_id) != data["requestId"].lower():
        raise ValueError("Invalid request ID.")
    data["requestId"] = str(request_id)
    for field in ("parentName", "studentName"):
        value = data[field].replace("\u3000", " ").replace("\xa0", " ")
        if not value.strip() or not value.isprintable() or len(value) > 100:
            raise ValueError("Invalid name.")
        data[field] = value.strip()

    email = data["email"].strip(" ")
    local, _, domain = email.partition("@")
    if (len(email) > 254 or not re.fullmatch(r"[a-zA-Z0-9.!#$%&'*+/=?^_\x60{|}~-]{1,64}", local)
            or local.startswith(".") or local.endswith(".") or ".." in local
            or "." not in domain or not all(
                re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?", label)
                for label in domain.split("."))):
        raise ValueError("Invalid email.")
    data["email"] = email
    if "age" in fields and (type(data["age"]) not in (float, int) or not 1 <= data["age"] <= 18):
        raise ValueError("Invalid age.")
    if data["lang"] not in ("en", "zh"):
        raise ValueError("Invalid language.")
    return data


def append_application(data, *, tab, headers, fields, namespace, details):
    # Never allow a retry to change the original submission. Each application
    # type owns its own namespace so one sheet cannot suppress a different form.
    identity = json.dumps({k: data[k] for k in fields}, sort_keys=True).encode()
    if "age" in fields:
        details = [data["age"], *details]
    return append_once(
        tab=tab, headers=headers, key=namespace + data["requestId"].replace("-", ""),
        prefix=namespace.upper(), fingerprint=sha256(identity).hexdigest(),
        values=[
            datetime.now(timezone.utc).isoformat(), data["parentName"], data["email"],
            data["studentName"], *details, data["lang"], data["requestId"],
        ],
    )


def deliver_application_email(data, internal, subject, lines):
    family, team, subject = _email_delivery([data["email"]], subject)
    resend.Emails.send({
        "from": "HelloChinese <hello@hellochinese.info>",
        "to": team if internal else family, "reply_to": family if internal else team,
        "subject": subject, "text": "\n\n".join([subject, *lines]),
        "html": "".join(f"<p>{escape(line)}</p>" for line in [subject, *lines]),
    })
