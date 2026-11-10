
from fastapi import APIRouter, UploadFile, File, Form, HTTPException

from app.controllers.pyq_controller import (
    ingest_pyqs_controller
)

router = APIRouter(
    prefix="/courses",
    tags=["Previous Year Questions"]
)


@router.post("/{course_id}/pyqs")
async def ingest_pyqs_route(
    course_id: str,
    year: int = Form(...),
    file: UploadFile = File(...)
):

    try:
        if file.content_type != "application/pdf":
            raise HTTPException(
                status_code=400,
                detail="Only PDF files are supported"
            )

        pdf_bytes = await file.read()

        if not pdf_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded PDF is empty"
            )

        result = ingest_pyqs_controller(
            course_id=course_id,
            year=year,
            pdf_source=pdf_bytes
        )

        return result

    except HTTPException:
        raise

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    finally:
        await file.close()
