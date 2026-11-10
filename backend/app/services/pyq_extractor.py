
import json

from google.genai import types

from app.config.gemini import client, MODEL


EXTRACTION_PROMPT = """
You are an examination paper parser.

Extract every question from the supplied previous-year
question paper.

Rules:

1. Extract complete questions.
2. Preserve case studies and all their subquestions together.
3. Preserve the original question wording.
4. Extract the total marks assigned to each question.
5. Identify the question type:
   - case_study
   - descriptive
   - short_answer
   - mcq
   - numerical
   - other
6. Do not combine unrelated questions.
7. Do not omit internal choices.
8. Do not invent missing information.
9. If marks are unavailable, use 0.
10. Return valid JSON.

For every question, return:
- content
- marks
- question_type
"""


def extract_pyq_questions(pdf_text: str):

    response = client.models.generate_content(
        model=MODEL,
        contents=f"""
        Parse the following examination paper:

        {pdf_text}
        """,
        config=types.GenerateContentConfig(
            system_instruction=EXTRACTION_PROMPT,
            response_mime_type="application/json"
        )
    )
    result = json.loads(response.text)

    if isinstance(result, dict):
        questions = result.get("questions", [])
    elif isinstance(result, list):
        questions = result
    else:
        raise ValueError("Unexpected Gemini response format")

    return questions
