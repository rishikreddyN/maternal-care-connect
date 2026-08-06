"""
Vectorstore management module using HuggingFace sentence-transformers embeddings and local ChromaDB.
"""
import os
import sys
from pathlib import Path
from typing import Optional

os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"

try:
    from langchain_huggingface import HuggingFaceEmbeddings
except ImportError:
    from langchain_community.embeddings import HuggingFaceEmbeddings

try:
    from langchain_chroma import Chroma
except ImportError:
    from langchain_community.vectorstores import Chroma


try:
    BASE_DIR = Path(__file__).resolve().parent
except NameError:
    BASE_DIR = Path.cwd()

CHROMA_DB_DIR = os.getenv("CHROMA_DB_DIR", str(BASE_DIR / "chroma_db"))
EMBEDDING_MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


_EMBEDDINGS_INSTANCE: Optional[HuggingFaceEmbeddings] = None
_VECTORSTORE_INSTANCE: Optional[Chroma] = None


def get_embedding_function() -> HuggingFaceEmbeddings:
    """
    Initialize and return cached HuggingFace embeddings (all-MiniLM-L6-v2).
    """
    global _EMBEDDINGS_INSTANCE
    if _EMBEDDINGS_INSTANCE is None:
        _EMBEDDINGS_INSTANCE = HuggingFaceEmbeddings(
            model_name=EMBEDDING_MODEL_NAME,
            model_kwargs={"device": "cpu"},
            encode_kwargs={"normalize_embeddings": True}
        )
    return _EMBEDDINGS_INSTANCE


def get_vectorstore(persist_directory: Optional[str] = None) -> Chroma:
    """
    Get or load the ChromaDB vector store instance persisted locally.
    
    :param persist_directory: Path to persistent Chroma storage directory.
    :return: Chroma vector store instance.
    """
    global _VECTORSTORE_INSTANCE
    target_dir = persist_directory or CHROMA_DB_DIR
    os.makedirs(target_dir, exist_ok=True)
    
    if _VECTORSTORE_INSTANCE is None or persist_directory is not None:
        embeddings = get_embedding_function()
        vs = Chroma(
            collection_name="ammacare_rag",
            embedding_function=embeddings,
            persist_directory=target_dir
        )
        if persist_directory is None:
            _VECTORSTORE_INSTANCE = vs
        return vs
    return _VECTORSTORE_INSTANCE


def is_vectorstore_empty(vectorstore: Optional[Chroma] = None) -> bool:
    """
    Check if ChromaDB collection is empty or uninitialized.
    
    :param vectorstore: Optional Chroma vector store instance.
    :return: True if empty or nonexistent, False otherwise.
    """
    try:
        vs = vectorstore or get_vectorstore()
        collection = vs._collection
        return collection.count() == 0
    except Exception:
        return True
