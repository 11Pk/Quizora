# Quizora

Quizora is a full-stack question generator that turns course PDFs and previous-year question PDFs into exam-style questions. It uses FastAPI, Next.js, ChromaDB, and Google Gemini.

## Features

- Upload course material PDFs
- Upload previous-year question PDFs
- Generate MCQ, short-answer, and long-answer questions
- Match generated questions with similar previous-year questions

## Prerequisites

- Python 3.10 or newer
- Node.js 20 or newer
- A Google Gemini API key

## Setup

### 1. Configure the backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env` and replace `your_gemini_api_key` with your Gemini API key.

Start the backend:

```bash
uvicorn app.main:app --reload
```

The API will run at `http://127.0.0.1:8000`.

### 2. Configure the frontend

Open another terminal:

```bash
cd frontend
npm install
```

The frontend uses `http://127.0.0.1:8000` as the backend URL by default. To change it, copy the example environment file:

```bash
copy .env.example .env
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:3000`.

## How to Use

1. Enter a course ID.
2. Upload a course-material PDF and/or a previous-year question PDF.
3. Enter a topic and choose the number and marks for each question type.
4. Generate the question paper.

Uploaded PDFs must contain selectable text. Scanned or image-only PDFs are not supported.
