import re

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def clean_text(text):
    """
    Normalize text before TF-IDF processing.
    """
    if not isinstance(text, str):
        return ""

    text = text.lower()
    text = text.replace("\u00a0", " ")
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"[^\w\s+#.]", " ", text)

    return text.strip()


def calculate_similarity(resume_text, job_description):
    """
    Calculate TF-IDF cosine similarity between
    resume text and job description.

    Returns a percentage between 0 and 100.
    """

    resume = clean_text(resume_text)
    description = clean_text(job_description)

    # Handle empty inputs
    if not resume or not description:
        return 0.0

    documents = [resume, description]

    try:
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True,
            max_features=10000
        )

        matrix = vectorizer.fit_transform(documents)

        # Handle empty vocabulary
        if matrix.shape[1] == 0:
            return 0.0

        similarity = cosine_similarity(
            matrix[0:1],
            matrix[1:2]
        )[0][0]

        score = float(similarity * 100)

        # Keep score within valid range
        score = max(0.0, min(100.0, score))

        return round(score, 2)

    except ValueError:
        return 0.0


def match_jobs(resume_text, jobs):
    """
    Calculate and rank jobs based on text similarity.

    Expected job structure:
    {
        "id": "...",
        "title": "...",
        "company": "...",
        "description": "..."
    }
    """

    results = []

    if not isinstance(resume_text, str) or not resume_text.strip():
        return results

    if not jobs:
        return results

    for job in jobs:

        description = job.get("description") or ""

        score = calculate_similarity(
            resume_text,
            description
        )

        results.append({
            "job_id": job.get("id"),
            "job_title": job.get("title", "Untitled position"),
            "company": job.get("company", "Company not specified"),
            "match_percentage": score
        })

    return sorted(
        results,
        key=lambda item: item["match_percentage"],
        reverse=True
    )
