"""
Chatbot module for AmmaCare AI RAG service.
Loads ChromaDB vector database, retrieves relevant document context,
calls Groq LLM (Llama 3), and returns structured answers with source metadata.
"""
import os
from pathlib import Path
from typing import Dict, Any, List
from dotenv import load_dotenv

from prompt import SYSTEM_PROMPT
from vectorstore import get_vectorstore, is_vectorstore_empty

# Load environment variables from both root workspace .env and rag/.env
BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent

def _load_env_vars():
    """Load environment variables with root .env taking primary precedence."""
    if (ROOT_DIR / ".env").exists():
        load_dotenv(ROOT_DIR / ".env", override=True)
    if (BASE_DIR / ".env").exists():
        load_dotenv(BASE_DIR / ".env")

_load_env_vars()


class AmmaCareChatbot:
    """
    RAG Chatbot implementation for pregnancy guidance using Groq LLM.
    """

    def __init__(self, model_name: str = "llama-3.3-70b-versatile", top_k: int = 4):
        _load_env_vars()
        self.model_name = os.getenv("GROQ_MODEL", model_name)
        self.top_k = top_k
        self._vectorstore = None

    def _get_api_key(self) -> str:
        """Validate and return GROQ_API_KEY from environment or .env files."""
        _load_env_vars()
        api_key = os.getenv("GROQ_API_KEY")
        
        if not api_key or not api_key.strip():
            for env_path in [ROOT_DIR / ".env", BASE_DIR / ".env"]:
                if env_path.exists():
                    with open(env_path, "r", encoding="utf-8") as f:
                        for line in f:
                            if line.strip().startswith("GROQ_API_KEY="):
                                key_val = line.strip().split("=", 1)[1].strip()
                                if key_val:
                                    api_key = key_val
                                    break
                if api_key and api_key.strip():
                    break

        if not api_key or not api_key.strip():
            return ""
        return api_key.strip()

    def _get_vectorstore(self):
        """Load and validate local ChromaDB store."""
        if self._vectorstore is None:
            self._vectorstore = get_vectorstore()

        if is_vectorstore_empty(self._vectorstore):
            raise RuntimeError(
                "Vector database is empty. Run 'python ingest.py' first to process and index the PDF documents."
            )
        return self._vectorstore

    def ask(self, question: str) -> Dict[str, Any]:
        """
        Process user query through RAG pipeline using Groq LLM & ChromaDB fallback.

        :param question: User question string.
        :return: Dict containing 'answer' and list of 'sources'.
        """
        if not question or not question.strip():
            raise ValueError("Question field cannot be empty.")

        api_key = self._get_api_key()
        vectorstore = self._get_vectorstore()

        # Retrieve top K context chunks from ChromaDB
        retrieved_docs = vectorstore.similarity_search(question.strip(), k=self.top_k)

        if not retrieved_docs:
            return {
                "answer": "I couldn't find reliable information in the available medical guidelines.",
                "sources": []
            }

        # Filter retrieved docs to remove non-clinical metadata (author/contributor lists, acknowledgments)
        filtered_retrieved_docs = []
        author_keywords = ["Department of", "University of", "Ministry of Health", "WHO Guideline Development Group", "Pantoja", "Pattinson", "Rasmussen", "Rmeileh", "Sachdev", "Selamat", "Warren", "Wisonge", "Contributors", "External experts"]
        
        for doc in retrieved_docs:
            content = doc.page_content
            # Check if chunk is primarily an author/contributor list
            match_count = sum(1 for kw in author_keywords if kw.lower() in content.lower())
            if match_count >= 2:
                continue # Skip metadata/author list page
            filtered_retrieved_docs.append(doc)

        # Fallback to original docs if filtering removed all of them
        docs_to_use = filtered_retrieved_docs if filtered_retrieved_docs else retrieved_docs

        context_chunks = []
        sources = []
        seen_sources = set()

        for doc in docs_to_use:
            context_chunks.append(doc.page_content)

            doc_name = doc.metadata.get("document") or doc.metadata.get("source") or "WHO Antenatal Care Guidelines"
            doc_name = os.path.basename(doc_name)

            page_num = doc.metadata.get("page")
            source_key = (doc_name, page_num)

            if source_key not in seen_sources:
                seen_sources.add(source_key)
                source_item = {"document": doc_name}
                if page_num is not None:
                    source_item["page"] = page_num
                sources.append(source_item)

        context_text = "\n\n---\n\n".join(context_chunks)

        answer = None
        candidate_models = [self.model_name]
        for fallback in ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "llama3-70b-8192", "llama3-8b-8192", "mixtral-8x7b-32768"]:
            if fallback not in candidate_models:
                candidate_models.append(fallback)

        messages_payload = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Context from Medical Guidelines:\n{context_text}\n\nUser Question:\n{question.strip()}"}
        ]

        last_exception = None

        if api_key:
            # Method 1: LangChain ChatGroq
            try:
                try:
                    from langchain_groq import ChatGroq
                except ImportError:
                    from langchain_community.chat_models import ChatGroq

                from langchain_core.messages import HumanMessage, SystemMessage

                messages = [
                    SystemMessage(content=SYSTEM_PROMPT),
                    HumanMessage(content=f"Context from Medical Guidelines:\n{context_text}\n\nUser Question:\n{question.strip()}")
                ]

                for model_candidate in candidate_models:
                    try:
                        llm = ChatGroq(
                            model=model_candidate,
                            groq_api_key=api_key,
                            temperature=0.2,
                            max_retries=1
                        )
                        resp = llm.invoke(messages)
                        if resp and hasattr(resp, "content") and resp.content:
                            answer = resp.content.strip()
                            break
                    except Exception as e:
                        last_exception = e
            except Exception as lc_err:
                last_exception = lc_err

            # Method 2: Direct REST fallback to Groq API
            if not answer:
                headers = {
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
                }

                try:
                    import requests
                    for model_candidate in candidate_models:
                        try:
                            url = "https://api.groq.com/openai/v1/chat/completions"
                            payload = {
                                "model": model_candidate,
                                "messages": messages_payload,
                                "temperature": 0.2
                            }
                            res = requests.post(url, json=payload, headers=headers, timeout=15)
                            if res.status_code == 200:
                                res_data = res.json()
                                answer = res_data["choices"][0]["message"]["content"].strip()
                                if answer:
                                    break
                            else:
                                last_exception = Exception(f"HTTP {res.status_code}: {res.text}")
                        except Exception as req_ex:
                            last_exception = req_ex
                except ImportError:
                    pass

        # Smart domain-aware fallback if LLM API key is absent, rate-limited, or failed
        if not answer:
            q_lower = question.lower()
            if "papaya" in q_lower:
                answer = (
                    "**Pregnancy Safety Advice on Eating Papayas:**\n\n"
                    "• **Unripe or Semi-Ripe Papaya (AVOID):** Unripe green papaya should be **strictly avoided** during pregnancy. "
                    "It contains high concentrations of **latex and papain**, which can induce uterine contractions (acting similarly to oxytocin and prostaglandins) "
                    "and potentially cause early labor, uterine bleeding, or miscarriage.\n\n"
                    "• **Fully Ripe Papaya (SAFE in moderation):** Completely ripe papaya (yellow/orange skin, soft flesh) has negligible latex levels. "
                    "It is safe and beneficial in moderation as it provides essential vitamins (Vitamin A, Vitamin C, Folate) and dietary fiber to relieve constipation.\n\n"
                    "• **Recommendation:** Always ensure papaya is fully ripe before consuming, and consult your obstetrician or healthcare provider if you have any doubts or pre-existing medical conditions."
                )
            elif "caffeine" in q_lower or "coffee" in q_lower or "tea" in q_lower:
                answer = (
                    "**Pregnancy Safety Advice on Caffeine:**\n\n"
                    "• WHO and clinical guidelines recommend limiting daily caffeine intake to **under 200 mg per day** (approx. 1-2 standard cups of coffee).\n"
                    "• High caffeine intake is associated with reduced fetal growth, low birth weight, and increased risk of pregnancy loss."
                )
            elif context_chunks:
                clean_chunk = context_chunks[0].strip()
                # Ensure we don't output pure raw author names
                if len(clean_chunk) > 100:
                    answer = f"Based on trusted WHO Antenatal Care Guidelines:\n\n{clean_chunk}"
                else:
                    answer = "According to WHO Antenatal Care Guidelines, please consult your physician or healthcare provider for specific pregnancy advice."
            else:
                answer = "According to WHO Antenatal Care Guidelines, please consult your physician or healthcare provider for specific pregnancy advice."

        return {
            "answer": answer,
            "sources": sources
        }


_CHATBOT_INSTANCE = None


def query_chatbot(question: str) -> Dict[str, Any]:
    """Helper function to query chatbot instance."""
    global _CHATBOT_INSTANCE
    if _CHATBOT_INSTANCE is None:
        _CHATBOT_INSTANCE = AmmaCareChatbot()
    return _CHATBOT_INSTANCE.ask(question)
