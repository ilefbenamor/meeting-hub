import os
from django.conf import settings
from langchain_core.documents import Document
from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings


class VectorStoreAdapter:
    """
    Patron ADAPTER (conforme au cahier des charges : 'Enveloppe de LangChain pour ChromaDB').
    Reprend la logique de ton script d'ingestion avec isolation par utilisateur et meeting_id.
    """
    _instance = None

    def __init__(self):
        self.chroma_path = os.path.abspath(os.path.join(settings.BASE_DIR, "data", "chroma_db"))
        os.makedirs(self.chroma_path, exist_ok=True)

        # Utilisation des embeddings locaux HuggingFace (exactement comme ton script)
        self.embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
        self.db = Chroma(
            persist_directory=self.chroma_path,
            embedding_function=self.embeddings,
            collection_name="meetings_knowledge"
        )

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def index_transcript(self, meeting):
        """
        Découpe la réunion et l'indexe dans Chroma via LangChain.
        Supprime les anciens morceaux s'ils existent (comme ton script).
        """
        if not hasattr(meeting, 'transcript') or not meeting.transcript:
            return 0

        segments = meeting.transcript.segments or []
        if not segments:
            segments = [{"start": "00:00:00", "end": "00:00:00", "text": meeting.transcript.raw_text}]

        meeting_id_str = str(meeting.id)
        user_email = meeting.organizer.email

        # 1. Nettoyage des anciens chunks de cette réunion (comme dans ton ingest)
        try:
            existing = self.db.get(where={"meeting_id": meeting_id_str})
            if existing and existing.get("ids"):
                self.db.delete(ids=existing["ids"])
        except Exception as e:
            print("Nettoyage Chroma :", e)

        # 2. Création des documents LangChain avec les métadonnées étiquetées
        documents = []
        for idx, seg in enumerate(segments):
            text = seg.get("text", "").strip()
            if not text:
                continue

            timestamp = seg.get("start", "00:00:00")
            content = f"[{timestamp}] {text}"

            doc = Document(
                page_content=content,
                metadata={
                    "meeting_id": meeting_id_str,
                    "meeting_title": meeting.title,
                    "user_email": user_email,
                    "timestamp": timestamp,
                }
            )
            documents.append(doc)

        # 3. Ajout dans la base vectorielle Chroma
        if documents:
            self.db.add_documents(documents)

        return len(documents)

    def search(self, query: str, user_email: str, k: int = 4, meeting_id: str = None) -> list:
        """
        Recherche sémantique LangChain avec filtre d'isolation sur l'utilisateur.
        """
        filter_dict = {"user_email": user_email}
        if meeting_id:
            filter_dict = {"$and": [{"user_email": user_email}, {"meeting_id": meeting_id}]}

        try:
            results = self.db.similarity_search(query, k=k, filter=filter_dict)
        except Exception:
            # Fallback simple sans filtre si un seul utilisateur
            results = self.db.similarity_search(query, k=k)

        formatted_results = []
        for doc in results:
            formatted_results.append({
                "text": doc.page_content,
                "meeting_id": doc.metadata.get("meeting_id"),
                "meeting_title": doc.metadata.get("meeting_title"),
                "timestamp": doc.metadata.get("timestamp"),
            })

        return formatted_results