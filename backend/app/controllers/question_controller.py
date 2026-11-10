from app.services.retriever import retrieve_context
from app.services.pyq_retreiver import (retrieve_similar_pyqs)
from app.services.question_generation import generate_questions


def generate_questions_controller(
    course_id: str,
    topic: str,
    instructions: str,
    question_config: dict,
    learning_history: dict | None = None
):
    # 1. Retrieve relevant context from the knowledge base
    context = retrieve_context(
        topic=topic,
        course_id=course_id,
        top_k=5
    )

    if not context:
        raise ValueError(
            "No relevant study material found for this topic."
        )
    
    # 2.Retrieve similar previous-year questions
    # 2. Retrieve similar previous-year questions
    pyq_examples = retrieve_similar_pyqs(
        topic=topic,
        course_id=course_id,
        n_results=5
    )

    # 3. Generate questions using Gemini
    questions = generate_questions(
        topic=topic,
        instructions=instructions,
        question_config=question_config,
        context=context,
        pyq_examples=pyq_examples,
        learning_history=learning_history
    )

    return {
      "message": "Questions generated successfully",
        "course_id": course_id,
        "topic": topic,
        "pyq_examples_used": len(pyq_examples),
        "questions": questions.model_dump()
    }