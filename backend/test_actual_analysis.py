
from app.services.supabase_client import get_supabase
from app.services.resume_parser import extract_resume_text
from app.services.analysis_service import analyze_resume

client = get_supabase()

resume_id = "f0ff6197-2af0-4c76-bd85-a3ddcbfee3db"

# Find the existing resume
response = (
    client.table("resumes")
    .select("id, user_id, file_path")
    .eq("id", resume_id)
    .single()
    .execute()
)

resume = response.data

# Download actual PDF from private Supabase Storage
pdf_bytes = (
    client.storage
    .from_("resumes")
    .download(resume["file_path"])
)

# Extract actual PDF text
resume_text = extract_resume_text(pdf_bytes)

# Run updated analysis
results = analyze_resume(
    client=client,
    user_id=resume["user_id"],
    resume_id=resume["id"],
    resume_text=resume_text
)

print("\nUPDATED JOB RECOMMENDATIONS")
print("=" * 40)

for job in results:
    print(f"\nJob: {job['job_title']}")
    print(f"Company: {job['company']}")
    print(f"Final Match: {job['match_percentage']}%")
    print(f"Skill Coverage: {job['skill_coverage']}%")
    print(f"Text Similarity: {job['text_similarity']}%")
    print(f"Matched: {job['matched_skills']}")
    print(f"Missing: {job['missing_skills']}")
