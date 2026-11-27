
import pymupdf

def extract_resume_text(pdf_bytes: bytes) -> str:
    """Extract text from a PDF resume."""

    try:
        with pymupdf.open(
            stream=pdf_bytes,
            filetype="pdf"
        ) as document:

            if document.is_encrypted:
                raise ValueError(
                    "Password-protected PDFs are not supported."
                )

            text = "\n".join(
                page.get_text() for page in document
            ).strip()

            if not text:
                raise ValueError(
                    "No readable text found. Scanned PDFs need OCR."
                )

            return text

    except ValueError:
        raise
    except Exception as error:
        raise ValueError("Invalid or unreadable PDF.") from error
