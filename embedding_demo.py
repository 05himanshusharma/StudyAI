import json
import uuid
import os
from dotenv import load_dotenv
from google import genai
import chromadb

from database import save_chat
load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

gemini_client = genai.Client(api_key=api_key)
from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
from text_chunker import split_text

# Step 1: Load the embedding model
model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

# Connect to ChromaDB
client = chromadb.PersistentClient(path="chroma_db")

collection = client.get_or_create_collection(
    name="data_structures_notes"
)

def index_pdf(pdf, filename):

    document_id = str(uuid.uuid4())

    chunks = []
    page_numbers = []

    # Extract text and create chunks
    for page_number, page in enumerate(pdf.pages, start=1):
        text = page.extract_text()

        if text:
            page_chunks = split_text(text)

            for chunk in page_chunks:
                chunks.append(chunk)
                page_numbers.append(page_number)

    # Check whether the PDF contains readable text
    if not chunks:
        raise ValueError("No readable text found in PDF")

    # Generate embeddings
    embeddings = model.encode(chunks)

    # Store new records
    collection.upsert(
        ids=[
            f"{document_id}_chunk_{i}"
            for i in range(len(chunks))
        ],
        documents=chunks,
        embeddings=embeddings.tolist(),
        metadatas=[
            {
                "document_id": document_id,
                "filename": filename,
                "page_number": page
            }
            for page in page_numbers
        ]
    )

    return {
        "document_id": document_id,
        "total_chunks": len(chunks)
    }



    


def generate_answer(question,document_id):
    

    # Convert question into embedding
    question_embedding = model.encode([question])[0]

    # Search ChromaDB
    results = collection.query(
        query_embeddings=[question_embedding.tolist()],
        n_results=3,
         where={"document_id": document_id},
        include=["documents", "metadatas", "distances"]
    )

    retrieved_distances = results["distances"][0]
    

    # Check relevance
    if not retrieved_distances or retrieved_distances[0] > 0.8:
        return {
            "answer": "Sorry, the answer is not available in this PDF.",
            "sources": []
        }

    # Retrieve chunks and page numbers
    retrieved_chunks = results["documents"][0]

    retrieved_page_numbers = [
        metadata["page_number"]
        for metadata in results["metadatas"][0]
    ]

    # Prepare context
    context_parts = []

    for chunk, page in zip(retrieved_chunks, retrieved_page_numbers):
        context_parts.append(
            f"Source page: {page}\nContent: {chunk}"
        )

    context = "\n\n".join(context_parts)

    # Create prompt
    prompt = f"""
    You are an AI study assistant.

    First explain the information supported by the PDF.
    Provide useful general knowledge in a separate section
    called "Additional Explanation".
    Do not mix PDF information with general knowledge.
    Never claim additional knowledge came from the PDF.
    If relevant information is missing, mention that.
    Explain everything in simple language.

    Context:
    {context}

    Question:
    {question}
    """

    # Generate AI answer
    response = gemini_client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    # Save chat history
    save_chat(question, response.text)

    # Return answer and sources
    return {
        "answer": response.text,
        "sources": retrieved_page_numbers
    }
   
def get_documents():

    records = collection.get(
        include=["metadatas"]
    )

    documents = {}

    for metadata in records["metadatas"]:

        if "document_id" in metadata:

            document_id = metadata["document_id"]

            documents[document_id] = {
                "document_id": document_id,
                "filename": metadata["filename"]
            }

    return list(documents.values())

def delete_document(document_id):

    records = collection.get(
        where={"document_id": document_id}
    )

    if not records["ids"]:
        return False

    collection.delete(ids=records["ids"])

    return True


def get_document_chunks(document_id):

    records = collection.get(
        where={"document_id": document_id},
        include=["documents"]
    )

    if not records["ids"]:
        return []

    # Pair chunk IDs with their text
    paired_chunks = list(zip(
        records["ids"],
        records["documents"]
    ))

    # Sort chunks by their original number
    paired_chunks.sort(
        key=lambda item: int(item[0].split("_")[-1])
    )

    # Return only the sorted text
    return [item[1] for item in paired_chunks]

def summarize_document(document_id):

    chunks = get_document_chunks(document_id)

    if not chunks:
        return {"summary": "Document not found."}

    batch_size = 20
    partial_summaries = []

    for i in range(0, len(chunks), batch_size):

        batch = chunks[i:i + batch_size]

        context = "\n\n".join(batch)

        prompt = f"""
        Summarize the following study material.
        Explain important concepts in simple language.
        Include key points useful for examinations.
        Use only the provided content.

        Content:
        {context}
        """

        response = gemini_client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        partial_summaries.append(response.text)

    
    combined_summary = "\n\n".join(partial_summaries)

    final_prompt = f"""
    Combine the following partial summaries into
    one well-organized study summary.

    Include:
    1. Overall summary
    2. Important concepts
    3. Key definitions
    4. Important points for examinations

    Remove repetitive information.
    Use simple language.
    Do not introduce unsupported facts.

    Partial summaries:
    {combined_summary}
    """

    final_response = gemini_client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=final_prompt
    )

    return {
        "summary": final_response.text,
        "total_chunks": len(chunks),
        "total_batches": len(partial_summaries)
    }
def generate_mcqs(document_id, num_questions):

    chunks = get_document_chunks(document_id)

    if not chunks:
        return {"message": "Document not found."}

    context = "\n\n".join(chunks[:30])

    prompt = f"""
    You are an AI study assistant.

    Generate exactly {num_questions} multiple-choice
    questions using the provided study material.

    Follow these rules:

    1. Each question must have four options.
    2. Each question must have only one correct answer.
    3. Provide a short explanation for each answer.
    4. Avoid duplicate questions.
    5. Use only the provided study material.
    6. Return only a valid JSON array.

    Each question must contain these fields:
    - question
    - options
    - correct_answer
    - explanation

    The correct_answer must exactly match one option.

    Study material:
    {context}
    """
    response = gemini_client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
        config={
            "response_mime_type": "application/json"
        }
    )

    try:
        mcqs = json.loads(response.text)

    except (json.JSONDecodeError, TypeError):
        raise ValueError("Gemini returned invalid JSON")

    if not isinstance(mcqs, list) or not mcqs:
        raise ValueError("Invalid MCQ format")

    for mcq in mcqs:

        if not isinstance(mcq, dict):
            raise ValueError("Invalid question format")

        options = mcq.get("options", [])

        if not isinstance(options, list) or len(options) != 4:
            raise ValueError("Each question must have four options")

        if mcq.get("correct_answer") not in options:
            raise ValueError("Invalid correct answer")

    return {
        "document_id": document_id,
        "total_questions": len(mcqs),
        "mcqs": mcqs
    }








