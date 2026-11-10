
from app.services.pyq_vector_store import (
    pyq_collection,
    embedding_model
)


def ingest_pyq_questions(
    questions: list,
    course_id: str,
    year: int
):
    documents = []
    metadatas = []
    ids = []

    for index, question in enumerate(questions):

        
        question_text = question["content"]

        embedding = embedding_model.encode(
            question_text
        ).tolist()

        documents.append(question_text)

        metadatas.append({
            "course_id": course_id,
            "year": year,
            "marks": question.get("marks", 0),
            "question_type": question.get(
                "question_type", "unknown"
            )
        })

        ids.append(f"{course_id}_{year}_{index}")

    embeddings = embedding_model.encode(
        documents
    ).tolist()

    pyq_collection.upsert(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas
    )

    return {
        "message": "PYQ questions ingested successfully",
        "count": len(documents)
    }
