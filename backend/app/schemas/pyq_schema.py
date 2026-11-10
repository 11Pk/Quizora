
from pydantic import BaseModel, Field


class PYQItem(BaseModel):
    content: str
    marks: int = Field(gt=0)
    question_type: str = "unknown"


class PYQIngestionRequest(BaseModel):
    year: int
    questions: list[PYQItem]
