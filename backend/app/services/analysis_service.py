from app.services.skill_extractor import extract_skills
from app.services.job_matcher import calculate_similarity


def normalize_skill_name(name):
    """Normalize skill names for consistent comparison."""
    if not isinstance(name, str):
        return ""

    return " ".join(name.strip().lower().split())


def analyze_resume(client, user_id, resume_id, resume_text):

    # 1. Validate resume text
    if not isinstance(resume_text, str) or not resume_text.strip():
        raise ValueError("Resume text cannot be empty.")

    # 2. Extract skills
    extracted = extract_skills(resume_text)

    # 3. Fetch master skills
    skills_response = (
        client.table("skills")
        .select("id, name, category")
        .execute()
    )

    all_skills = skills_response.data or []

    skill_lookup = {
        normalize_skill_name(item["name"]): item
        for item in all_skills
        if item.get("name")
    }

    # 4. Match extracted skills with database
    matched_resume_skills = []
    detected_names = set()

    for item in extracted:

        skill_name = normalize_skill_name(item.get("skill"))

        if skill_name in skill_lookup and skill_name not in detected_names:

            matched_resume_skills.append(
                skill_lookup[skill_name]
            )

            detected_names.add(skill_name)

    resume_skill_names = [
        item["name"]
        for item in matched_resume_skills
    ]

    resume_skill_set = {
        normalize_skill_name(name)
        for name in resume_skill_names
    }

    # 5. Fetch existing analyses
    old_analysis_response = (
        client.table("resume_analysis")
        .select("id")
        .eq("resume_id", resume_id)
        .eq("user_id", user_id)
        .execute()
    )

    old_analysis = old_analysis_response.data or []

    # 6. Delete old recommendations
    for record in old_analysis:

        (
            client.table("recommendations")
            .delete()
            .eq("analysis_id", record["id"])
            .eq("user_id", user_id)
            .execute()
        )

    # 7. Delete old analyses
    (
        client.table("resume_analysis")
        .delete()
        .eq("resume_id", resume_id)
        .eq("user_id", user_id)
        .execute()
    )

    # 8. Refresh resume skills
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

    # 9. Fetch active jobs
    jobs_response = (
        client.table("jobs")
        .select("*")
        .eq("is_active", True)
        .execute()
    )

    jobs = jobs_response.data or []

    # 10. Fetch job skill requirements
    requirements_response = (
        client.table("job_skills")
        .select("job_id, skill_id, required_level")
        .execute()
    )

    requirements = requirements_response.data or []

    # 11. Build requirements lookup
    requirements_by_job = {}

    for requirement in requirements:

        job_id = requirement["job_id"]

        requirements_by_job.setdefault(job_id, []).append(
            requirement
        )

    # 12. Build skill lookup by ID
    skills_by_id = {
        item["id"]: item
        for item in all_skills
    }

    results = []

    # 13. Analyze each job
    for job in jobs:

        job_id = job["id"]

        job_requirements = requirements_by_job.get(job_id, [])

        required_skills = []
        required_levels = {}

        for requirement in job_requirements:

            skill = skills_by_id.get(requirement["skill_id"])

            if not skill:
                continue

            skill_name = skill["name"]

            if skill_name not in required_skills:
                required_skills.append(skill_name)

                required_levels[skill_name] = (
                    requirement.get("required_level") or "Not specified"
                )

        # 14. Identify matched and missing skills
        matched = [
            skill
            for skill in required_skills
            if normalize_skill_name(skill) in resume_skill_set
        ]

        missing = [
            skill
            for skill in required_skills
            if normalize_skill_name(skill) not in resume_skill_set
        ]

        # 15. Calculate skill coverage
        if required_skills:

            skill_score = (
                len(matched) / len(required_skills)
            ) * 100

        else:
            skill_score = 0.0

        # 16. Calculate text similarity
        description = job.get("description") or ""

        text_score = calculate_similarity(
            resume_text,
            description
        )

        # 17. Calculate final match score
        if required_skills:

            final_score = (
                skill_score * 0.70
                + text_score * 0.30
            )

            scoring_method = (
                "70% skill coverage + 30% text similarity"
            )

        else:

            final_score = text_score

            scoring_method = (
                "100% text similarity (no required skills configured)"
            )

        final_score = round(
            max(0.0, min(100.0, final_score)),
            2
        )

        skill_score = round(skill_score, 2)
        text_score = round(text_score, 2)

        # 18. Save analysis
        analysis_response = (
            client.table("resume_analysis")
            .insert({
                "user_id": user_id,
                "resume_id": resume_id,
                "job_id": job_id,
                "match_score": final_score,
                "matched_skills": matched,
                "missing_skills": missing,
                "analysis_details": {
                    "resume_skills": resume_skill_names,
                    "required_skills": required_skills,
                    "required_levels": required_levels,
                    "skill_score": skill_score,
                    "text_score": text_score,
                    "skill_weight": 70 if required_skills else 0,
                    "text_weight": 30 if required_skills else 100,
                    "scoring_method": scoring_method
                }
            })
            .execute()
        )

        if not analysis_response.data:

            raise RuntimeError(
                f"Failed to save analysis for job: {job.get('title')}"
            )

        analysis_id = analysis_response.data[0]["id"]

        # 19. Save recommendation
        client.table("recommendations").insert({
            "user_id": user_id,
            "analysis_id": analysis_id,
            "job_id": job_id,
            "recommendation_score": final_score
        }).execute()

        # 20. Build API response
        results.append({
            "job_id": job_id,
            "job_title": job.get("title"),
            "company": job.get("company"),
            "match_percentage": final_score,
            "matched_skills": matched,
            "missing_skills": missing,
            "skill_coverage": skill_score,
            "text_similarity": text_score,
            "required_levels": required_levels
        })

    # 21. Return highest matching jobs first
    return sorted(
        results,
        key=lambda item: item["match_percentage"],
        reverse=True
    )
