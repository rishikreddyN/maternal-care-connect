"""
FastAPI application for AmmaCare RAG service.
Provides GET / health status endpoint and POST /chat endpoint.
"""
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from chatbot import query_chatbot

app = FastAPI(
    title="AmmaCare RAG Service",
    description="Standalone RAG service for pregnancy guidance using medical guidelines.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SourceMetadata(BaseModel):
    document: str
    page: Optional[int] = None


class ChatRequest(BaseModel):
    question: str = Field(
        ...,
        description="User question regarding pregnancy health",
        example="Can I drink coffee during pregnancy?"
    )


class ChatResponse(BaseModel):
    answer: str
    sources: List[SourceMetadata]


@app.get("/", status_code=status.HTTP_200_OK)
def read_root() -> Dict[str, str]:
    """
    Health check endpoint.
    """
    return {"status": "running"}


@app.post(
    "/chat",
    response_model=ChatResponse,
    status_code=status.HTTP_200_OK
)
def chat_endpoint(request: ChatRequest) -> Dict[str, Any]:
    """
    Accepts question input, performs context retrieval from ChromaDB,
    and returns Groq-generated answer with source metadata.
    """
    if not request.question or not request.question.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Field 'question' cannot be empty."
        )

    try:
        response = query_chatbot(request.question)
        return response
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )
    except RuntimeError as re:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(re)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred while processing your request: {str(e)}"
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)


