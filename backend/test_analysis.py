
from app.services.supabase_client import get_supabase
from app.services.analysis_service import analyze_resume

client = get_supabase()

# Test resume
resume_text = """
UDAY BEHRA
Python Developer

Technical Skills:
Python, SQL, Pandas, NumPy,
Machine Learning, React, Flask, GitHub.

Education:
Bachelor of Computer Applications.
"""

# Find a real resume record belonging to your test user.
resumes = (
    client.table("resumes")
    .select("id, user_id")
    .limit(1)
    .execute()
)

if not resumes.data:
    print("No uploaded resume record found.")
    print("Upload a test PDF first.")
else:
    resume = resumes.data[0]

    results = analyze_resume(
        client=client,
        user_id=resume["user_id"],
        resume_id=resume["id"],
        resume_text=resume_text
    )

    print("\nAI RESUME ANALYSIS")
    print("------------------")

    for job in results:
        print(f"\nJob: {job['job_title']}")
        print(f"Company: {job['company']}")
        print(f"Match: {job['match_percentage']}%")
        print(f"Matched skills: {job['matched_skills']}")
        print(f"Missing skills: {job['missing_skills']}")
