
from app.services.job_matcher import match_jobs

resume = """
Python developer with knowledge of SQL,
Machine Learning, Pandas, NumPy, React and Flask.
"""

jobs = [
    {
        "id": 1,
        "title": "Python Developer",
        "company": "ABC Technologies",
        "description": """
        Python, Flask, SQL, REST API development,
        backend development and Git.
        """
    },
    {
        "id": 2,
        "title": "Data Scientist",
        "company": "XYZ Analytics",
        "description": """
        Machine Learning, Python, Pandas,
        NumPy, Scikit-learn and data analysis.
        """
    },
    {
        "id": 3,
        "title": "Frontend Developer",
        "company": "Web Solutions",
        "description": """
        HTML, CSS, JavaScript, React,
        UI development and frontend design.
        """
    }
]

results = match_jobs(resume, jobs)

print("JOB MATCHING RESULTS")
print("--------------------")

for job in results:
    print(
        f'{job["title"]} | '
        f'{job["company"]} | '
        f'{job["match_percentage"]}%'
    )
