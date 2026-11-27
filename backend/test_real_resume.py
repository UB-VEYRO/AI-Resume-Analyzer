
from app.services.resume_parser import extract_resume_text
from app.services.skill_extractor import extract_skills

pdf_path = input("Enter full path of your resume PDF: ")

try:
    with open(pdf_path, "rb") as file:
        pdf_bytes = file.read()

    text = extract_resume_text(pdf_bytes)
    skills = extract_skills(text)

    print("\nEXTRACTED RESUME TEXT")
    print("---------------------")
    print(text[:3000])

    print("\nDETECTED SKILLS")
    print("---------------------")

    for item in skills:
        print(f'{item["skill"]} | {item["category"]}')

    print("\nTotal detected skills:", len(skills))

except Exception as error:
    print("Error:", error)
