from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
from fastapi.middleware.cors import CORSMiddleware
from database import get_chats 
from embedding_demo import (
    generate_answer,
    index_pdf,
    get_documents,
    delete_document,
    summarize_document,
    generate_mcqs
)
from pydantic import BaseModel,Field
from fastapi import FastAPI, UploadFile, File, HTTPException
from pypdf import PdfReader
from io import BytesIO

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_methods=["*"],
    allow_headers=["*"]
)


BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend"

app.mount(
    "/static",
    StaticFiles(directory=FRONTEND_DIR),
    name="static"
)

@app.get("/")
def home():
     return FileResponse(FRONTEND_DIR / "index.html")


@app.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):

    # Step 1: Check file extension
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file"
        )

    # Step 2: Read uploaded file
    contents = await file.read()

    # Step 3: Check whether file is empty
    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    # Step 4: Index the uploaded PDF
    try:
        pdf = PdfReader(BytesIO(contents))

        result = index_pdf(pdf, file.filename)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to process this PDF"
        )

    # Step 5: Return response
    return {
        "message": "PDF indexed successfully!",
        "filename": file.filename,
        "document_id": result["document_id"],
        "total_pages": len(pdf.pages),
        "total_chunks": result["total_chunks"]
    }


class QuestionRequest(BaseModel):
    question: str
    document_id: str


@app.post("/ask")
def ask_question(request: QuestionRequest):
    result = generate_answer(
        request.question,
        request.document_id
    )
    return result
@app.get("/documents")
def list_documents():
    return get_documents()
@app.delete("/documents/{document_id}")
def remove_document(document_id: str):

    success = delete_document(document_id)

    if not success:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    return {"message": "Document deleted successfully!"}
@app.get("/history")
def chat_history():

    chats = get_chats()

    return [
        {
            "id": chat[0],
            "question": chat[1],
            "answer": chat[2]
        }
        for chat in chats
    ]
class SummaryRequest(BaseModel):
    document_id: str
    
@app.post("/summarize")
def summarize(request: SummaryRequest):

    result = summarize_document(request.document_id)

    return result
class MCQRequest(BaseModel):
    document_id: str
    num_questions: int = Field(default=5, ge=1, le=10)
@app.post("/generate-mcq")
def create_mcqs(request: MCQRequest):

    try:
        result = generate_mcqs(
            request.document_id,
            request.num_questions
        )

        return result

    except ValueError as e:
        raise HTTPException(
            status_code=502,
            detail=str(e)
        )