from flask import Flask, request, Response, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from services.spring_registration import validate_registration, validate_trial_date
from services.trial_interest import normalize_trial_interest
from services.email_service import (
    send_saturday_interest_email,
    send_free_trial_email,
    send_private_lessons_email,
    send_sunday_program_email,
)
from services.sheets_service import (
    append_sunday_registration,
    append_saturday_interest,
    append_private_lessons,
    append_free_trial,
)
import os

load_dotenv()

allowed_origins = ["http://localhost:5173"] 

FRONTEND_URL = os.getenv("FRONTEND_URL")

if FRONTEND_URL:
    allowed_origins.append(FRONTEND_URL)

app = Flask(__name__)
CORS(app, origins=allowed_origins, supports_credentials=True)

@app.route("/trial-email", methods=["POST"])
def send_trial_email():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Missing or invalid JSON body"}), 400

    parent = data.get("parent") or {}
    if not parent.get("email") or not parent.get("name"):
        return jsonify({"error": "Parent name and email are required"}), 400

    if not validate_trial_date(data.get("trialDate")):
        return jsonify({"error": "Please select an available Spring 2027 class date."}), 400

    try:
        send_free_trial_email(data)
    except Exception:
        app.logger.exception("Free trial email failed")
        return jsonify({"error": "Could not send confirmation email"}), 500

    try:
        append_free_trial(data)
    except Exception:
        app.logger.exception("Free trial sheet append failed")

    return jsonify({"message": "OK"}), 200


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
    try:
        append_free_trial(data)
    except Exception:
        app.logger.exception("Trial interest sheet append failed")
    return jsonify({"message": "Request received; date not confirmed"}), 200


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


@app.route("/sunday-registration-email", methods=["POST"])
def sunday_registration_email():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error" : "Missing or invalid JSON body"}), 400
    
    parent = data.get("parent") or {}
    if not parent.get("email") or not parent.get("name"):
        return jsonify({"error" : "Parent name and email are required"}), 400

    try:
        data["eventRsvp"] = validate_registration(data)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    try:
        send_sunday_program_email(data)
    except Exception:
        app.logger.exception("Sunday Registration email failed")
        return jsonify({"error" : "Could not send confirmation email"}), 500

    try:
        append_sunday_registration(data)
    except Exception:
        app.logger.exception("Sunday Registration sheet append failed")
        return jsonify({"error": "Registration could not be saved. Please contact Hello Chinese."}), 500

    return jsonify({"message": "OK"}), 200


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
