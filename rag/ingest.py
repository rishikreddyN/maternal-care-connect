"""
Document ingestion script for AmmaCare AI RAG service.
Reads PDFs from rag/data/, extracts text, splits into chunks,
generates HuggingFace embeddings, and persists them into ChromaDB.
"""
import os
import sys
from pathlib import Path
from typing import List

os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"

try:
    from langchain_text_splitters import RecursiveCharacterTextSplitter
    from langchain_core.documents import Document
except ImportError:
    from langchain.text_splitter import RecursiveCharacterTextSplitter
    from langchain.schema import Document

from vectorstore import get_vectorstore, CHROMA_DB_DIR

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"


def load_pdfs_from_directory(data_dir: Path) -> List[Document]:
    """
    Scan directory for PDF files and extract pages using pypdf.PdfReader.
    """
    if not data_dir.exists() or not data_dir.is_dir():
        raise FileNotFoundError(f"Data directory not found at path: '{data_dir}'")

    pdf_files = list(data_dir.glob("*.pdf"))
    if not pdf_files:
        raise FileNotFoundError(f"No PDF files found in directory: '{data_dir}'")

    all_docs = []
    print(f"[+] Found {len(pdf_files)} PDF file(s) in '{data_dir}':", flush=True)
    for pdf_path in pdf_files:
        print(f"   - Loading: {pdf_path.name}...", flush=True)
        try:
            from pypdf import PdfReader
            reader = PdfReader(str(pdf_path))
            file_name = pdf_path.name
            extracted_count = 0
            author_keywords = ["WHO Guideline Development Group", "Department of Family Medicine", "University of Pretoria", "Ministry of Health", "External experts", "WHO Secretariat"]
            for idx, page in enumerate(reader.pages):
                text = page.extract_text() or ""
                if text.strip():
                    # Skip metadata/contributor pages
                    match_count = sum(1 for kw in author_keywords if kw.lower() in text.lower())
                    if match_count >= 2:
                        continue
                    doc = Document(
                        page_content=text,
                        metadata={
                            "document": file_name,
                            "page": idx + 1,
                            "source": file_name,
                        }
                    )
                    all_docs.append(doc)
                    extracted_count += 1
            print(f"     [SUCCESS] Extracted {extracted_count} page(s) from {file_name}", flush=True)
        except Exception as e:
            print(f"     [ERROR] Failed to load {file_name}: {e}", flush=True)

    return all_docs


def ingest_documents():
    """
    Run full ingestion pipeline: load PDFs, split into chunks, generate embeddings, and store in ChromaDB.
    """
    print("==================================================")
    print("Starting Document Ingestion for AmmaCare RAG")
    print("==================================================")

    try:
        raw_documents = load_pdfs_from_directory(DATA_DIR)
        if not raw_documents:
            print("[WARNING] No readable text content found in PDFs.")
            sys.exit(1)

        print(f"\nTotal document pages loaded: {len(raw_documents)}")

        print("\nSplitting documents into text chunks...")
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len,
            is_separator_regex=False,
        )
        chunks = text_splitter.split_documents(raw_documents)
        print(f"[+] Created {len(chunks)} text chunks.")

        print(f"\nGenerating embeddings (all-MiniLM-L6-v2) & building ChromaDB...")
        print(f"Storage Location: {CHROMA_DB_DIR}")

        vectorstore = get_vectorstore(CHROMA_DB_DIR)
        try:
            vectorstore.delete_collection()
            vectorstore = get_vectorstore(CHROMA_DB_DIR)
        except Exception:
            pass

        batch_size = 100
        for i in range(0, len(chunks), batch_size):
            batch = chunks[i : i + batch_size]
            vectorstore.add_documents(batch)
            print(f"   Progress: {min(i + batch_size, len(chunks))}/{len(chunks)} chunks embedded...", flush=True)

        print("\n[SUCCESS] Ingestion complete! Persistent database saved at:", CHROMA_DB_DIR, flush=True)
        print("==================================================", flush=True)

    except FileNotFoundError as fnf_err:
        print(f"\n[ERROR] Ingestion Error: {fnf_err}", flush=True)
        sys.exit(1)
    except Exception as e:
        print(f"\n[ERROR] Ingestion Failed: {str(e)}", flush=True)
        sys.exit(1)


if __name__ == "__main__":
    ingest_documents()
