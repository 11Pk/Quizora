
from app.services.pdf_parsing import parse_pdf

from app.services.pyq_extractor import (
    extract_pyq_questions
)

from app.services.pyq_ingestion import ingest_pyq_questions


def ingest_pyqs_controller(
    course_id: str,
    year: int,
    pdf_source: bytes
):

    # 1. Extract text from PDF
    pdf_text = parse_pdf(pdf_source)

    # 2. Extract individual questions using Gemini
    questions = extract_pyq_questions(pdf_text)

    if not questions:
        raise ValueError("No questions extracted from PDF")

    # 3. Store questions in PYQ Chroma collection
    result = ingest_pyq_questions(
        course_id=course_id,
        year=year,
        questions=questions
    )

    return {
        **result,
        "extracted_questions": len(questions)
    }
