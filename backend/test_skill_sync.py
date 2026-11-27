from app.services.supabase_client import get_supabase
from app.services.resume_parser import extract_resume_text
from app.services.skill_extractor import extract_skills

client = get_supabase()

pdf_path = r"D:\unknown\uday resume.pdf"

with open(pdf_path, "rb") as file:
    pdf_bytes = file.read()

text = extract_resume_text(pdf_bytes)
extracted = extract_skills(text)

response = client.table("skills").select("id, name, category").execute()
database_skills = response.data or []

lookup = {
    item["name"].strip().lower(): item
    for item in database_skills
}

print("\nSKILL SYNCHRONIZATION CHECK")
print("=" * 40)

for item in extracted:
    name = item["skill"].strip().lower()

    if name in lookup:
        print(f"[FOUND]   {item['skill']}")
    else:
        print(f"[MISSING] {item['skill']}")

print("\nTOTAL EXTRACTED:", len(extracted))
print(
    "TOTAL DATABASE MATCHES:",
    sum(1 for item in extracted if item["skill"].strip().lower() in lookup)
)