
import re

SKILL_DATABASE = {
    "programming": [
        "python", "java", "c", "c++", "c#",
        "javascript", "typescript", "php",
        "ruby", "go", "rust"
    ],

    "data_science": [
        "machine learning", "deep learning",
        "data science", "artificial intelligence",
        "pandas", "numpy", "scikit-learn",
        "tensorflow", "pytorch", "matplotlib",
        "seaborn", "natural language processing",
        "nlp", "computer vision", "statistics"
    ],

    "database": [
        "sql", "mysql", "postgresql",
        "mongodb", "sqlite", "supabase", "oracle"
    ],

    "web_development": [
        "html", "css", "react", "node.js",
        "flask", "django", "express",
        "angular", "vue", "bootstrap",
        "rest api", "frontend development"
    ],

    "tools": [
        "git", "github", "power bi", "excel",
        "docker", "jupyter", "visual studio",
        "vs code", "tableau", "anaconda"
    ],

    "cloud": [
        "aws", "azure", "google cloud"
    ],

    "computer_science": [
        "data structures", "algorithms"
    ],

    "office_skills": [
        "data entry", "ms office", "microsoft office"
    ],

    "certification": [
        "dca"
    ]
}


# Alternate phrases used in resumes
SKILL_ALIASES = {
    "website designing": "frontend development",
    "frontent": "frontend development",
    "frontend": "frontend development",
    "data structure": "data structures",
    "diploma in computer application": "dca"
}


def extract_skills(text):

    if not isinstance(text, str) or not text.strip():
        return []

    normalized_text = text.lower()

    # Normalize alternate skill names
    for alias, canonical in SKILL_ALIASES.items():

        pattern = (
            r"(?<![a-z0-9])"
            + re.escape(alias)
            + r"(?![a-z0-9])"
        )

        if re.search(pattern, normalized_text):
            normalized_text += " " + canonical

    results = []

    # Extract recognized skills
    for category, skills in SKILL_DATABASE.items():

        for skill in skills:

            pattern = (
                r"(?<![a-z0-9+#.])"
                + re.escape(skill)
                + r"(?![a-z0-9+#.])"
            )

            if re.search(pattern, normalized_text):

                results.append({
                    "skill": skill,
                    "category": category
                })

    return results
