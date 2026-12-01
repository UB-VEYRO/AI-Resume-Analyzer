import re
from functools import lru_cache


SKILL_DATABASE = {
    "programming": [
        "python", "java", "c", "c++", "c#", "javascript",
        "typescript", "php", "ruby", "go", "rust"
    ],

    "data_science": [
        "machine learning", "deep learning",
        "data science", "artificial intelligence",
        "pandas", "numpy", "scikit-learn",
        "tensorflow", "pytorch", "matplotlib",
        "seaborn", "natural language processing",
        "nlp", "computer vision", "statistics",
        "keras", "scipy", "data analysis"
    ],

    "database": [
        "sql", "mysql", "postgresql", "mongodb",
        "sqlite", "supabase", "oracle", "redis"
    ],

    "web_development": [
        "html", "css", "react", "node.js", "flask",
        "django", "express", "angular", "vue",
        "bootstrap", "rest api", "frontend development",
        "fastapi", "next.js", "tailwind css"
    ],

    "tools": [
        "git", "github", "power bi", "excel",
        "docker", "jupyter", "visual studio",
        "vs code", "tableau", "anaconda",
        "powershell", "linux", "postman"
    ],

    "cloud": [
        "aws", "azure", "google cloud"
    ],

    "computer_science": [
        "data structures", "algorithms",
        "object oriented programming", "oops",
        "operating systems", "computer networks"
    ],

    "office_skills": [
        "data entry", "ms office",
        "microsoft office", "word", "powerpoint"
    ],

    "certification": [
        "dca"
    ]
}


SKILL_ALIASES = {
    "website designing": "frontend development",
    "frontent": "frontend development",
    "frontend": "frontend development",
    "data structure": "data structures",
    "diploma in computer application": "dca",
    "cpp": "c++",
    "c plus plus": "c++",
    "c sharp": "c#",
    "js": "javascript",
    "javascript js": "javascript",
    "reactjs": "react",
    "react.js": "react",
    "nodejs": "node.js",
    "node js": "node.js",
    "scikit learn": "scikit-learn",
    "powerbi": "power bi",
    "ms excel": "excel",
    "machine-learning": "machine learning",
    "deep-learning": "deep learning",
    "artificial intelligence ai": "artificial intelligence",
}


def normalize_text(text):
    """Normalize resume text for consistent skill matching."""
    text = text.lower()
    text = text.replace("\u00a0", " ")
    text = re.sub(r"\s+", " ", text)

    for alias, canonical in SKILL_ALIASES.items():
        pattern = (
            r"(?<![a-z0-9])"
            + re.escape(alias)
            + r"(?![a-z0-9])"
        )
        text = re.sub(pattern, canonical, text)

    return text


@lru_cache(maxsize=256)
def compile_skill_patterns():
    """Compile patterns once to improve extraction performance."""
    patterns = []

    for category, skills in SKILL_DATABASE.items():
        for skill in skills:
            escaped = re.escape(skill)

            pattern = re.compile(
                r"(?<![a-z0-9+#])"
                + escaped
                + r"(?![a-z0-9+#])",
                re.IGNORECASE
            )

            patterns.append((category, skill, pattern))

    return patterns


def extract_skills(text):
    """
    Extract recognized skills from resume text.

    Returns:
        [
            {"skill": "python", "category": "programming"}
        ]
    """

    if not isinstance(text, str) or not text.strip():
        return []

    normalized_text = normalize_text(text)

    results = []
    detected = set()

    for category, skill, pattern in compile_skill_patterns():

        if pattern.search(normalized_text):
            if skill not in detected:
                results.append({
                    "skill": skill,
                    "category": category
                })
                detected.add(skill)

    return results
