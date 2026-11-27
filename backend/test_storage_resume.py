
from app.services.supabase_client import get_supabase
from app.services.resume_parser import extract_resume_text
from app.services.skill_extractor import extract_skills

client = get_supabase()

# Replace this with the NEW resume ID from Postman
user_id = "499a9360-879b-4de1-b55c-3d11cbf52200"
resume_id = "883b333b-4248-4196-a90b-c7fbee311ecd"

storage_path = f"{user_id}/{resume_id}.pdf"

try:
    response = client.storage.from_("resumes").download(storage_path)

    text = extract_resume_text(response)
    extracted = extract_skills(text)

    print("\nSUPABASE STORED PDF CHECK")
    print("=" * 40)

    for item in extracted:
        print(f"[FOUND] {item['skill']}")

    print("\nTOTAL SKILLS:", len(extracted))

except Exception as error:
    print("ERROR:", error)
