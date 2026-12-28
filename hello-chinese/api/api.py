from flask import Flask, request, Response, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from services.spring_registration import validate_registration
from services.lunar_new_year import EventClosed, normalize_event_registration
from services.trial_interest import normalize_dated_trial, normalize_trial_interest
from services.placement import PlacementClosed, normalize_placement
from services.placement_email import send_placement_confirmation, send_placement_notification
from services.placement_sheet import PlacementStorageError, append_placement_registration
from services.email_service import (
    StagingEmailMismatch,
    check_event_destination,
    send_event_registration_email,
    send_saturday_interest_email,
    send_free_trial_email,
    send_private_lessons_email,
    send_sunday_program_email,
)
from services.sheets_service import (
    append_event_registration,
    append_sunday_registration,
    append_saturday_interest,
    append_private_lessons,
    append_free_trial,
)
from services.study_tour import normalize_tour_interest, send_tour_email
from services.study_tour_sheet import save_tour_interest
from services import campus_application, personalized_application, testing_inquiry
from services.sheet_append import RequestConflict
import os

load_dotenv()

allowed_origins = ["http://localhost:5173"] 

FRONTEND_URL = os.getenv("FRONTEND_URL")

if FRONTEND_URL:
    allowed_origins.append(FRONTEND_URL)

app = Flask(__name__)
CORS(app, origins=allowed_origins, supports_credentials=True)


@app.get("/trial-ready")
def trial_ready():
    """Let the trial form reach the worker before the family submits any data."""
    return Response(status=204, headers={"Cache-Control": "no-store"})


def _trial_receipt(data, message):
    # A delivered request is already in the team's inbox. Report any sheet
    # failure separately so staff can reconcile it without a second email.
    try:
        append_free_trial(data)
    except Exception:
        app.logger.error("Trial email delivered but sheet write unconfirmed. Check Free Trial Requests.")
        return jsonify(message=message, sheetSaved=False), 200
    return jsonify(message=message, sheetSaved=True), 200


@app.route("/trial-email", methods=["POST"])
def send_trial_email():
    request.max_content_length = 16 * 1024
    try:
        data = normalize_dated_trial(request.get_json(silent=True))
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    try:
        send_free_trial_email(data)
    except Exception:
        app.logger.exception("Free trial email failed")
        return jsonify({"error": "Could not send confirmation email"}), 500

    return _trial_receipt(data, "OK")


@app.route("/trial-interest-email", methods=["POST"])
def send_trial_interest_email():
    """An undated request, not a reservation. Keep dated /trial-email intact."""
    try:
        data = normalize_trial_interest(request.get_json(silent=True))
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    try:
        send_free_trial_email(data)
    except Exception:
        app.logger.exception("Trial interest email failed")
        return jsonify({"error": "Could not send request email"}), 500
    return _trial_receipt(data, "Request received; date not confirmed")


@app.route("/study-tour-interest", methods=["POST"])
def study_tour_interest():
    # Up to 20 names and schools, including JSON-escaped Chinese characters.
    request.max_content_length = 96 * 1024
    try:
        contact = normalize_tour_interest(request.get_json(silent=True))
    except ValueError as exc:
        return jsonify(error=str(exc)), 400

    try:
        # Enforce staging restrictions on both destinations before any write.
        check_event_destination(contact["email"])
        created = save_tour_interest(contact)
    except Exception:
        app.logger.error("Could not save study tour interest")
        return jsonify(error="Could not save your interest. Please try again."), 503

    def deliver(internal):
        try:
            send_tour_email(contact, internal=internal)
            return True
        except Exception:
            # The list is durable. A mail failure must not trigger another signup.
            app.logger.error("Study tour %s email failed after save", "team" if internal else "family")
            return False

    return jsonify(
        success=True, duplicate=not created,
        emailSent=created and deliver(False), teamNotified=created and deliver(True),
    )


@app.route("/personalized-application", methods=["POST"])
def apply_for_personalized_class():
    return _submit_application(personalized_application)


@app.route("/campus-application", methods=["POST"])
def apply_for_campus():
    return _submit_application(campus_application)


@app.route("/testing-inquiry", methods=["POST"])
def inquire_about_testing():
    return _submit_application(testing_inquiry, report_delivery=True)


def _submit_application(service, *, report_delivery=False):
    request.max_content_length = 16 * 1024
    try:
        body = request.get_json(silent=True)
        # Ignore cached enrollment forms' legacy trial metadata before validation
        # and retry fingerprinting. Testing inquiries keep strict fields.
        if service in (campus_application, personalized_application) and isinstance(body, dict):
            body.pop("discovery", None)
        data = service.normalize_application(body)
    except ValueError:
        return jsonify(error="Invalid application details."), 400

    try:
        check_event_destination(data["email"])
        created = service.save_application(data)
    except RequestConflict:
        return jsonify(error="This request ID was used for a different application."), 409
    except Exception:
        app.logger.error("Could not save application to %s", service.TAB)
        return jsonify(error="Could not save the application. Please try again."), 503

    def deliver(internal):
        try:
            service.send_application_email(data, internal=internal)
            return True
        except Exception:
            # A saved application is valid even if a receipt could not be sent.
            app.logger.error("%s %s email failed after save", service.TAB,
                             "team" if internal else "family")
            return False

    receipt = created and deliver(False)
    notification = created and deliver(True)
    if report_delivery:
        return jsonify(success=True, duplicate=not created, emailSent=receipt, teamNotified=notification)
    return jsonify(success=True)


@app.route("/private-lesson-email", methods=["POST"])
def send_private_lesson_email():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error" : "Missing or invalid JSON body"}), 400

    parent = data.get("parentName") or {}
    if not data.get("email") or not parent:
        return jsonify({"error" : "Parent name and email are required"}), 400

    try:
        send_private_lessons_email(data)
    except Exception:
        app.logger.exception("Private Lessons email failed")
        return jsonify({"error": "Could not send confirmation email"}), 500

    try:
        append_private_lessons(data)
    except Exception:
        app.logger.exception("Private Lessons sheets append failed")

    return jsonify({"message": "OK"}), 200


@app.route("/saturday-interest-email", methods=["POST"])
def saturday_interest_email():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error" : "Missing or invalid JSON body"}), 400

    parent = data.get("parentName") or {}
    if not data.get("email") or not parent:
            return jsonify({"error" : "Parent name and email are required"}), 400

    try:
        send_saturday_interest_email(data)
    except Exception:
        app.logger.exception("Saturday Interest email failed")
        return jsonify({"error" : "Could not send confirmation email"}), 500

    try:
        append_saturday_interest(data)
    except Exception:
        app.logger.exception("Saturday Interest List sheet append failed")
    
    return jsonify({"message": "OK"}), 200


@app.route("/placement-rsvp", methods=["POST"])
def placement_rsvp():
    try:
        data = normalize_placement(request.get_json(silent=True))
    except PlacementClosed as exc:
        return jsonify(error=str(exc)), 410
    except ValueError as exc:
        return jsonify(error=str(exc)), 400

    try:
        # Apply the same staging inbox and test-sheet restrictions before any write.
        check_event_destination(data["email"])
    except StagingEmailMismatch:
        app.logger.warning("Placement RSVP blocked step=test_email")
        return jsonify(code="placement_test_email", error="Use the designated test email."), 403
    except Exception:
        app.logger.error("Placement RSVP blocked step=destination")
        return jsonify(code="placement_unavailable", error="RSVP service unavailable."), 503

    try:
        created = append_placement_registration(data)
    except PlacementStorageError as exc:
        # Provider messages can contain request URLs, sheet IDs or family details.
        app.logger.error("Placement RSVP failed step=%s status=%s cause=%s",
                         exc.step, exc.status, type(exc.__cause__).__name__)
        code = "placement_busy" if exc.transient else "placement_storage"
        return jsonify(code=code, error="Could not verify your RSVP."), 503
    except Exception as exc:
        app.logger.error("Placement RSVP failed step=save cause=%s", type(exc).__name__)
        return jsonify(code="placement_storage", error="Could not verify your RSVP."), 503

    def deliver(send, recipient):
        try:
            send(data)
            return True
        except Exception:
            # Never log family details or ask families to rebook a saved place.
            app.logger.error("Placement %s email failed after save", recipient)
            return False

    return jsonify(
        success=True, duplicate=not created,
        emailSent=created and deliver(send_placement_confirmation, "parent"),
        teamNotified=created and deliver(send_placement_notification, "team"),
    )


@app.route("/lunar-new-year-registration", methods=["POST"])
def register_lunar_new_year():
    try:
        data = normalize_event_registration(request.get_json(silent=True))
    except EventClosed as exc:
        return jsonify(error=str(exc)), 410
    except ValueError as exc:
        return jsonify(error=str(exc)), 400

    try:
        check_event_destination(data["parent"]["email"])
        if not append_event_registration(data):
            return jsonify(error="Please contact Hello Chinese to review an existing RSVP."), 409
    except Exception:
        app.logger.exception("Lunar New Year registration could not be saved")
        return jsonify(error="Registration unavailable. Please contact Hello Chinese."), 503

    # A saved RSVP is valid even if Resend is unavailable. Do not ask parents
    # to submit again when it is only the confirmation email that failed.
    sent = True
    try:
        send_event_registration_email(data)
    except Exception:
        sent = False
        app.logger.exception("Lunar New Year confirmation email failed")
    return jsonify(registered=True, admissionDue=data["admissionDue"], emailSent=sent)


@app.route("/sunday-registration-email", methods=["POST"])
def sunday_registration_email():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify(error="Missing or invalid JSON body"), 400

    parent = data.get("parent")
    if not isinstance(parent, dict) or any(
        not isinstance(parent.get(key), str) or not parent[key].strip()
        for key in ("email", "name")
    ):
        return jsonify(error="Parent name and email are required"), 400

    try:
        # Old clients must not change the retry key or attach a trial source.
        data.pop("discovery", None)
        data["eventRsvp"] = validate_registration(data)
    except ValueError as exc:
        return jsonify(error=str(exc)), 400

    try:
        # Preserve the staging recipient and workbook restrictions before saving.
        check_event_destination(parent["email"])
        created = append_sunday_registration(data)
    except Exception:
        app.logger.error("Sunday registration save could not be confirmed")
        return jsonify(error="Registration could not be saved. Please contact Hello Chinese."), 503

    if not created:
        return jsonify(message="OK", duplicate=True, emailSent=None)
    try:
        send_sunday_program_email(data)
    except Exception:
        app.logger.error("Sunday registration saved but confirmation failed")
        return jsonify(message="OK", emailSent=False)
    return jsonify(message="OK", emailSent=True)


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
