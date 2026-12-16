# StudyAI - AI-Powered Study Assistant

StudyAI is an AI-powered learning application that
transforms PDF study material into an interactive
learning experience.

It uses Retrieval-Augmented Generation (RAG) to
retrieve relevant information from uploaded PDFs
and generate context-based answers.

The application also supports PDF summarization,
interactive MCQs, source page references,
mathematical equation rendering and chat history.

## Problem Statement

Students often struggle to find relevant information
in lengthy study materials. StudyAI helps students
understand, revise and practice their study material
through a single interactive platform.
## Key Features

- PDF uploading and text extraction
- Multiple document management
- RAG-based question answering
- Vector similarity search using ChromaDB
- Source page references
- AI-powered PDF summarization
- Interactive MCQ generation
- Quiz scoring and progress tracking
- Persistent chat history using SQLite
- Drag-and-drop PDF upload
- Dark and light mode with theme persistence
- Markdown and mathematical equation rendering
- Responsive dashboard
- Input validation and error handling

## Technology Stack

### Backend
- Python
- FastAPI
- Uvicorn
- PyPDF

### Artificial Intelligence
- Google Gemini
- Sentence Transformers
- Retrieval-Augmented Generation (RAG)

### Database
- ChromaDB
- SQLite

### Frontend
- HTML
- CSS
- JavaScript
- Marked.js
- DOMPurify
- KaTeX

### Development Tools
- VS Code
- Git
- GitHub
- Python Virtual Environment
## How StudyAI Works

### Document Indexing

1. Upload a PDF.
2. Extract text and page numbers using PyPDF.
3. Divide text into overlapping chunks.
4. Generate embeddings using Sentence Transformers.
5. Store embeddings, chunks and metadata in ChromaDB.

### Question Answering

1. Receive the user's question through FastAPI.
2. Convert the question into an embedding.
3. Retrieve relevant chunks from the selected PDF.
4. Pass the retrieved context to Gemini.
5. Generate a context-based answer.
6. Save the conversation in SQLite.
7. Display the answer with source page references.
## Local Installation and Setup

### 1. Create a virtual environment

```powershell
python -m venv venv
```

### 2. Activate the virtual environment (Windows)

```powershell
.\venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```powershell
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a .env file using .env.example as a template.
Configure your Gemini API key privately.

### 5. Start the backend

```powershell
python -m uvicorn main:app --reload
```

### 6. Open the application

Visit http://127.0.0.1:8000 in your browser.

FastAPI serves both the frontend and backend.
No separate frontend server is required.

### 7. API Documentation

Visit http://127.0.0.1:8000/docs to explore
and test the backend API endpoints.

## Current Limitations

- Scanned PDFs requiring OCR are not supported.
- AI responses may occasionally contain inaccuracies.
- MCQ generation uses a limited portion of the document.
- Internet connectivity is required for Gemini.
- Currently designed for local, single-user usage.

## Future Improvements

- User authentication
- OCR support for scanned PDFs
- Topic-based MCQ generation
- Document-specific chat history
- Cloud deployment
- Improved retrieval accuracy
## Application Screenshots

### 1. Dark Mode Dashboard
![Dashboard](screenshots/dashboard.png)

### 2. AI-Powered Question Answering
![Ask AI](screenshots/ask-ai.png)

### 3. Source Page References
![Source References](screenshots/source-references.png)

### 4. PDF Summarization
![Summary](screenshots/summary.png)

### 5. Mathematical Equation Rendering
![Math Rendering](screenshots/math-rendering.png)

### 6. Interactive MCQ Quiz
![Quiz](screenshots/quiz.png)

### 7. Light Mode Dashboard
![Light Mode](screenshots/light-mode.png)