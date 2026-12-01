
import uuid

from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename

from app.services.supabase_client import get_supabase
from app.services.resume_parser import extract_resume_text
from app.services.analysis_service import analyze_resume

resume_bp = Blueprint("resume", __name__)

ALLOWED_SIZE = 5 * 1024 * 1024


def authenticate_user():
    """Authenticate the request using its Supabase access token."""

    auth_header = request.headers.get("Authorization", "")

    if not auth_header.startswith("Bearer "):
        return None, None, (
            jsonify({"error": "Authentication required"}), 401
        )

    token = auth_header.split(" ", 1)[1].strip()

    if not token:
        return None, None, (
            jsonify({"error": "Invalid token"}), 401
        )

    client = get_supabase()
    user_response = client.auth.get_user(token)
    user = user_response.user

    if not user:
        return None, None, (
            jsonify({"error": "Invalid user"}), 401
        )

    return client, str(user.id), None


@resume_bp.route("/history", methods=["GET"])
def get_resume_history():
    """Return the authenticated user's resume history and analysis."""

    try:
        client, user_id, auth_error = authenticate_user()

        if auth_error:
            return auth_error

        # 1. Fetch this user's resumes
        resumes_response = (
            client.table("resumes")
            .select("id, file_name, status, created_at, file_path")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(50)
            .execute()
        )

        resumes = resumes_response.data or []

        if not resumes:
            return jsonify({
                "status": "success",
                "total_resumes": 0,
                "completed_resumes": 0,
                "processing_resumes": 0,
                "failed_resumes": 0,
                "resumes": []
            }), 200

        resume_ids = [resume["id"] for resume in resumes]

        # 2. Fetch analysis records belonging to this user
        analysis_response = (
            client.table("resume_analysis")
            .select(
                "id, resume_id, job_id, match_score, "
                "matched_skills, missing_skills, "
                "analysis_details, created_at"
            )
            .eq("user_id", user_id)
            .in_("resume_id", resume_ids)
            .order("created_at", desc=True)
            .execute()
        )

        analyses = analysis_response.data or []

        # 3. Fetch corresponding job details
        job_ids = list({
            item["job_id"]
            for item in analyses
            if item.get("job_id")
        })

        jobs = []

        if job_ids:
            jobs_response = (
                client.table("jobs")
                .select("id, title, company")
                .in_("id", job_ids)
                .execute()
            )

            jobs = jobs_response.data or []

        job_lookup = {
            job["id"]: job
            for job in jobs
        }

        # 4. Group analysis results by resume
        analysis_lookup = {}

        for item in analyses:
            resume_id = item["resume_id"]

            job = job_lookup.get(item.get("job_id"), {})

            recommendation = {
                "analysis_id": item["id"],
                "job_id": item["job_id"],
                "job_title": job.get("title", "Unknown Job"),
                "company": job.get("company", "Unknown Company"),
                "match_percentage": float(item.get("match_score") or 0),
                "matched_skills": item.get("matched_skills") or [],
                "missing_skills": item.get("missing_skills") or [],
            }

            analysis_lookup.setdefault(resume_id, []).append(
                recommendation
            )

        # 5. Prepare final resume history
        history = []

        for resume in resumes:
            resume_id = resume["id"]
            recommendations = analysis_lookup.get(resume_id, [])

            resume_skills = set()

            for recommendation in recommendations:
                resume_skills.update(
                    recommendation["matched_skills"]
                )

            # Use stored resume skills when available
            if recommendations:
                first_analysis = next(
                    (
                        item for item in analyses
                        if item["resume_id"] == resume_id
                    ),
                    None
                )

                if first_analysis:
                    details = (
                        first_analysis.get("analysis_details") or {}
                    )

                    stored_skills = details.get("resume_skills") or []

                    if stored_skills:
                        resume_skills = set(stored_skills)

            history.append({
                "resume_id": resume_id,
                "file_name": resume["file_name"],
                "status": resume["status"],
                "created_at": resume["created_at"],
                "total_analyses": len(recommendations),
                "extracted_skills": sorted(resume_skills),
                "job_recommendations": recommendations
            })

        # 6. Calculate dashboard statistics
        completed = sum(
            1 for item in resumes
            if item.get("status") == "completed"
        )

        processing = sum(
            1 for item in resumes
            if item.get("status") == "processing"
        )

        failed = sum(
            1 for item in resumes
            if item.get("status") == "failed"
        )

        return jsonify({
            "status": "success",
            "total_resumes": len(resumes),
            "completed_resumes": completed,
            "processing_resumes": processing,
            "failed_resumes": failed,
            "resumes": history
        }), 200

    except Exception:
        current_app.logger.exception(
            "Resume history retrieval failed"
        )

        return jsonify({
            "error": "Unable to retrieve resume history."
        }), 500



@resume_bp.route("/<resume_id>/download", methods=["GET"])
def download_resume(resume_id):
    """Generate a temporary download URL for the authenticated user's resume."""

    try:
        # 1. Authenticate user
        client, user_id, auth_error = authenticate_user()

        if auth_error:
            return auth_error

        # 2. Find resume belonging to this user
        resume_response = (
            client.table("resumes")
            .select("id, file_name, file_path")
            .eq("id", resume_id)
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )

        resumes = resume_response.data or []

        if not resumes:
            return jsonify({
                "error": "Resume not found or access denied."
            }), 404

        resume = resumes[0]
        storage_path = resume.get("file_path")

        if not storage_path:
            return jsonify({
                "error": "Resume file path is unavailable."
            }), 404

        # 3. Generate signed URL (valid for 120 seconds)
        signed_response = (
            client.storage
            .from_("resumes")
            .create_signed_url(storage_path, 120)
        )

        signed_data = (
            signed_response.get("data", signed_response)
            if isinstance(signed_response, dict)
            else {}
        )

        download_url = (
            signed_data.get("signedURL")
            or signed_data.get("signedUrl")
            or signed_data.get("signed_url")
        )

        if not download_url:
            current_app.logger.error(
                "Supabase did not return a signed download URL."
            )

            return jsonify({
                "error": "Unable to generate download link."
            }), 500

        # 4. Return temporary URL
        return jsonify({
            "status": "success",
            "file_name": resume["file_name"],
            "download_url": download_url,
            "expires_in": 120
        }), 200

    except Exception:
        current_app.logger.exception(
            "Resume download URL generation failed"
        )

        return jsonify({
            "error": "Unable to generate resume download link."
        }), 500


@resume_bp.route("/<resume_id>", methods=["DELETE"])
def delete_resume(resume_id):
    """Delete an authenticated user's resume and related records."""

    try:
        # 1. Authenticate user
        client, user_id, auth_error = authenticate_user()

        if auth_error:
            return auth_error

        # 2. Verify resume ownership
        resume_response = (
            client.table("resumes")
            .select("id, file_name, file_path")
            .eq("id", resume_id)
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )

        resumes = resume_response.data or []

        if not resumes:
            return jsonify({
                "error": "Resume not found or access denied."
            }), 404

        resume = resumes[0]
        storage_path = resume.get("file_path")

        # 3. Find related analysis records
        analysis_response = (
            client.table("resume_analysis")
            .select("id")
            .eq("resume_id", resume_id)
            .eq("user_id", user_id)
            .execute()
        )

        analysis_ids = [
            item["id"]
            for item in (analysis_response.data or [])
        ]

        # 4. Delete related recommendations
        if analysis_ids:
            client.table("recommendations") \
                .delete() \
                .in_("analysis_id", analysis_ids) \
                .execute()

        # 5. Delete extracted resume skills
        client.table("resume_skills") \
            .delete() \
            .eq("resume_id", resume_id) \
            .execute()

        # 6. Delete resume analysis
        client.table("resume_analysis") \
            .delete() \
            .eq("resume_id", resume_id) \
            .eq("user_id", user_id) \
            .execute()

        # 7. Delete PDF from private Supabase Storage
        if storage_path:
            client.storage.from_("resumes").remove([storage_path])

        # 8. Delete resume metadata
        client.table("resumes") \
            .delete() \
            .eq("id", resume_id) \
            .eq("user_id", user_id) \
            .execute()

        return jsonify({
            "status": "success",
            "message": "Resume deleted successfully.",
            "resume_id": resume_id
        }), 200

    except Exception:
        current_app.logger.exception("Resume deletion failed")

        return jsonify({
            "error": "Unable to delete resume. Check server logs."
        }), 500

def upload_resume():

    resume_id = None
    client = None

    try:
        # 1. Authenticate user
        client, user_id, auth_error = authenticate_user()

        if auth_error:
            return auth_error

        # 2. Validate PDF
        if "resume" not in request.files:
            return jsonify({
                "error": "Please upload a PDF resume"
            }), 400

        file = request.files["resume"]

        if not file.filename:
            return jsonify({
                "error": "Filename missing"
            }), 400

        filename = secure_filename(file.filename)

        if not filename or not filename.lower().endswith(".pdf"):
            return jsonify({
                "error": "Only PDF files are allowed"
            }), 400

        pdf_bytes = file.read(ALLOWED_SIZE + 1)

        if len(pdf_bytes) > ALLOWED_SIZE:
            return jsonify({
                "error": "File exceeds 5 MB"
            }), 413

        if not pdf_bytes.startswith(b"%PDF-"):
            return jsonify({
                "error": "Invalid PDF document"
            }), 400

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
            "extracted_skills": list({
                skill
                for result in analysis_results
                for skill in result["matched_skills"]
            }),
            "job_recommendations": analysis_results
        }), 201

    except ValueError as error:
        return jsonify({
            "error": str(error)
        }), 400

    except Exception:
        current_app.logger.exception(
            "Resume processing failed"
        )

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
