
from app.services.pyq_vector_store import (
    pyq_collection,
    embedding_model
)


def retrieve_similar_pyqs(
    topic: str,
    course_id: str,
    n_results: int = 5,
    marks: int = None,
    question_type: str = None
):

    query_embedding = embedding_model.encode(
        topic
    ).tolist()

    filters = [
        {"course_id": {"$eq": course_id}}
    ]

    if marks is not None:
        filters.append(
            {"marks": {"$eq": marks}}
        )

    if question_type is not None:
        filters.append(
            {"question_type": {"$eq": question_type}}
        )

    where_filter = (
        filters[0] if len(filters) == 1
        else {"$and": filters}
    )

    results = pyq_collection.query(
        query_embeddings=[query_embedding],
        n_results=n_results,
        where=where_filter
    )

    similar_questions = results["documents"][0]

    return similar_questions
