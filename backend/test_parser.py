
from app.services.resume_parser import extract_resume_text

sample_text = """
UDAY BEHRA
Python Developer

Skills:
Python, SQL, React, Machine Learning

Education:
Bachelor of Computer Applications
"""

import pymupdf

pdf = pymupdf.open()
page = pdf.new_page()
page.insert_text((50, 50), sample_text)

pdf_bytes = pdf.tobytes()
pdf.close()

result = extract_resume_text(pdf_bytes)

print("PDF extraction successful!")
print("-" * 35)
print(result)
print("-" * 35)
print("Characters extracted:", len(result))
