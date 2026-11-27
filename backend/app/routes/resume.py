
import uuid

from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename

from app.services.supabase_client import get_supabase
from app.services.resume_parser import extract_resume_text
from app.services.analysis_service import analyze_resume

resume_bp = Blueprint("resume", __name__)

ALLOWED_SIZE = 5 * 1024 * 1024


@resume_bp.route("/upload", methods=["POST"])
def upload_resume():

    resume_id = None
    client = None

    try:
        # 1. Authenticate user
        auth_header = request.headers.get("Authorization", "")

        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authentication required"}), 401

        token = auth_header.split(" ", 1)[1].strip()

        if not token:
            return jsonify({"error": "Invalid token"}), 401

        client = get_supabase()

        user_response = client.auth.get_user(token)
        user = user_response.user

        if not user:
            return jsonify({"error": "Invalid user"}), 401

        user_id = str(user.id)

        # 2. Validate PDF
        if "resume" not in request.files:
            return jsonify({"error": "Please upload a PDF resume"}), 400

        file = request.files["resume"]

        if not file.filename:
            return jsonify({"error": "Filename missing"}), 400

        filename = secure_filename(file.filename)

        if not filename or not filename.lower().endswith(".pdf"):
            return jsonify({"error": "Only PDF files are allowed"}), 400

        pdf_bytes = file.read(ALLOWED_SIZE + 1)

        if len(pdf_bytes) > ALLOWED_SIZE:
            return jsonify({"error": "File exceeds 5 MB"}), 413

        if not pdf_bytes.startswith(b"%PDF-"):
            return jsonify({"error": "Invalid PDF document"}), 400

        # 3. Extract resume text
        extracted_text = extract_resume_text(pdf_bytes)

        # 4. Generate resume ID and Storage path
        resume_id = str(uuid.uuid4())
        storage_path = f"{user_id}/{resume_id}.pdf"

        # 5. Upload PDF to private Supabase Storage
        client.storage.from_("resumes").upload(
            path=storage_path,
            file=pdf_bytes,
            file_options={
                "content-type": "application/pdf",
                "upsert": "false"
            }
        )

        # 6. Save resume metadata
        client.table("resumes").insert({
            "id": resume_id,
            "user_id": user_id,
            "file_name": filename,
            "file_path": storage_path,
            "status": "processing"
        }).execute()

        # 7. Run AI resume analysis
        analysis_results = analyze_resume(
            client=client,
            user_id=user_id,
            resume_id=resume_id,
            resume_text=extracted_text
        )

        # 8. Mark processing as completed
        client.table("resumes").update({
            "status": "completed"
        }).eq("id", resume_id).eq(
            "user_id", user_id
        ).execute()

        # 9. Return complete results
        return jsonify({
            "status": "success",
            "message": "Resume analyzed successfully",
            "resume_id": resume_id,
            "extracted_text_length": len(extracted_text),
            "extracted_skills": analysis_results and
                list({
                    skill
                    for result in analysis_results
                    for skill in result["matched_skills"]
                }) or [],
            "job_recommendations": analysis_results
        }), 201

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except Exception:
        current_app.logger.exception("Resume processing failed")

        # Mark an existing resume record as failed
        if client and resume_id:
            try:
                client.table("resumes").update({
                    "status": "failed"
                }).eq("id", resume_id).execute()
            except Exception:
                current_app.logger.exception(
                    "Could not update resume status"
                )

        return jsonify({
            "error": "Resume processing failed. Check server logs."
        }), 500
