
from app.services.skill_extractor import extract_skills

sample_resume = """
UDAY BEHRA
BCA Student

Technical Skills:
C, C++, Java, Python, SQL, HTML, CSS,
JavaScript, React, Flask, Git, GitHub,
Machine Learning, Pandas, NumPy,
Power BI, Excel, TensorFlow.
"""

skills = extract_skills(sample_resume)

print("\nIMPROVED SKILL EXTRACTION")
print("-------------------------")

for item in skills:
    print(f'{item["skill"]} | {item["category"]}')

print("\nTotal skills:", len(skills))
