
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def calculate_similarity(resume_text, job_description):
    documents = [resume_text, job_description]

    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 2)
    )

    matrix = vectorizer.fit_transform(documents)

    similarity = cosine_similarity(
        matrix[0:1],
        matrix[1:2]
    )[0][0]

    return round(float(similarity * 100), 2)


def match_jobs(resume_text, jobs):
    results = []

    for job in jobs:
        score = calculate_similarity(
            resume_text,
            job["description"]
        )

        results.append({
            "job_id": job["id"],
            "title": job["title"],
            "company": job["company"],
            "match_percentage": score
        })

    return sorted(
        results,
        key=lambda item: item["match_percentage"],
        reverse=True
    )
