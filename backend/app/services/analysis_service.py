
from app.services.skill_extractor import extract_skills
from app.services.job_matcher import calculate_similarity


def analyze_resume(client, user_id, resume_id, resume_text):

    # 1. Extract skills from resume
    extracted = extract_skills(resume_text)

    # 2. Fetch master skills
    skills_response = (
        client.table("skills")
        .select("id, name, category")
        .execute()
    )

    all_skills = skills_response.data or []

    skill_lookup = {
        item["name"].strip().lower(): item
        for item in all_skills
    }

    # 3. Match extracted skills with database
    matched_resume_skills = []

    for item in extracted:
        skill_name = item["skill"].strip().lower()

        if skill_name in skill_lookup:
            matched_resume_skills.append(
                skill_lookup[skill_name]
            )

    resume_skill_names = [
        item["name"] for item in matched_resume_skills
    ]

    resume_skill_set = {
        name.lower() for name in resume_skill_names
    }

    # 4. Remove previous recommendations and analyses
    old_analysis_response = (
        client.table("resume_analysis")
        .select("id")
        .eq("resume_id", resume_id)
        .eq("user_id", user_id)
        .execute()
    )

    old_analysis = old_analysis_response.data or []

    for record in old_analysis:
        (
            client.table("recommendations")
            .delete()
            .eq("analysis_id", record["id"])
            .eq("user_id", user_id)
            .execute()
        )

    (
        client.table("resume_analysis")
        .delete()
        .eq("resume_id", resume_id)
        .eq("user_id", user_id)
        .execute()
    )

    # 5. Refresh resume skills
    (
        client.table("resume_skills")
        .delete()
        .eq("resume_id", resume_id)
        .execute()
    )

    if matched_resume_skills:
        skill_records = [
            {
                "resume_id": resume_id,
                "skill_id": item["id"],
                "confidence": 1.0
            }
            for item in matched_resume_skills
        ]

        (
            client.table("resume_skills")
            .insert(skill_records)
            .execute()
        )

    # 6. Fetch active jobs
    jobs_response = (
        client.table("jobs")
        .select("*")
        .eq("is_active", True)
        .execute()
    )

    jobs = jobs_response.data or []

    # 7. Fetch job requirements
    requirements_response = (
        client.table("job_skills")
        .select("job_id, skill_id, required_level")
        .execute()
    )

    requirements = requirements_response.data or []

    results = []

    # 8. Analyze each job
    for job in jobs:

        job_requirements = [
            item for item in requirements
            if item["job_id"] == job["id"]
        ]

        required_skill_ids = {
            item["skill_id"]
            for item in job_requirements
        }

        required_skills = [
            item["name"]
            for item in all_skills
            if item["id"] in required_skill_ids
        ]

        matched = [
            skill for skill in required_skills
            if skill.lower() in resume_skill_set
        ]

        missing = [
            skill for skill in required_skills
            if skill.lower() not in resume_skill_set
        ]

        # 9. Calculate skill coverage
        if required_skills:
            skill_score = (
                len(matched) / len(required_skills)
            ) * 100
        else:
            skill_score = 0.0

        # 10. Calculate text similarity
        description = job.get("description") or ""

        if description.strip() and resume_text.strip():
            text_score = calculate_similarity(
                resume_text,
                description
            )
        else:
            text_score = 0.0

        # 11. Calculate combined score
        if required_skills:
            final_score = (
                skill_score * 0.70
                + text_score * 0.30
            )
        else:
            final_score = text_score

        final_score = round(final_score, 2)

        # 12. Save analysis
        analysis_response = (
            client.table("resume_analysis")
            .insert({
                "user_id": user_id,
                "resume_id": resume_id,
                "job_id": job["id"],
                "match_score": final_score,
                "matched_skills": matched,
                "missing_skills": missing,
                "analysis_details": {
                    "resume_skills": resume_skill_names,
                    "required_skills": required_skills,
                    "skill_score": round(skill_score, 2),
                    "text_score": round(text_score, 2),
                    "scoring_method": "70% skill coverage + 30% text similarity"
                }
            })
            .execute()
        )

        if not analysis_response.data:
            raise RuntimeError(
                "Failed to save resume analysis"
            )

        analysis_id = analysis_response.data[0]["id"]

        # 13. Save recommendation
        client.table("recommendations").insert({
            "user_id": user_id,
            "analysis_id": analysis_id,
            "job_id": job["id"],
            "recommendation_score": final_score
        }).execute()

        results.append({
            "job_id": job["id"],
            "job_title": job["title"],
            "company": job["company"],
            "match_percentage": final_score,
            "matched_skills": matched,
            "missing_skills": missing,
            "skill_coverage": round(skill_score, 2),
            "text_similarity": round(text_score, 2)
        })

    # 14. Return highest matching jobs first
    return sorted(
        results,
        key=lambda item: item["match_percentage"],
        reverse=True
    )
