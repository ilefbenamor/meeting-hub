<div align="center">

# ⚡ Meeting Copilot

**An autonomous multi-agent system for meeting analysis, automated follow-up tracking, and multi-meeting semantic memory (RAG).**

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-6-092E20?logo=django&logoColor=white)
![DRF](https://img.shields.io/badge/DRF-REST_API-A30000)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![ChromaDB](https://img.shields.io/badge/ChromaDB-Vector_Store-FF6F00)
![LangChain](https://img.shields.io/badge/LangChain-RAG-1C3C3C)
![License](https://img.shields.io/badge/License-Academic-blue)

</div>

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Architecture](#️-architecture)
- [Processing Pipeline](#-processing-pipeline)
- [Design Patterns (GoF)](#-design-patterns-gof)
- [Tech Stack](#️-tech-stack)
- [Project Structure](#-project-structure)
- [Installation & Setup](#️-installation--setup)
- [Environment Variables](#-environment-variables)
- [REST API Reference](#-rest-api-reference)
- [Security](#-security)
- [Roadmap](#-roadmap)
- [Author](#-author)
- [License](#-license)

---

## 🎯 Overview

**Meeting Copilot** turns raw meeting recordings into actionable knowledge. A user creates a meeting, invites participants by email (with an embedded Jitsi video room), uploads the recording, and the system automatically:

1. **Transcribes** the audio with timestamps,
2. **Analyzes** the discussion with specialized LLM agents (summary, key points, decisions, action items),
3. **Tracks** follow-ups with a human-in-the-loop validation workflow,
4. **Remembers** every meeting in a vector database so users can ask questions across their entire meeting history, with answers grounded in cited sources.

---

## 🚀 Key Features

| Feature | Description |
|---|---|
| 🔐 **Google OAuth2 & Gmail API** | Secure sign-in with Google and dynamic token exchange (`gmail.send` scope) to send real invitations and follow-ups, with no raw passwords stored in `.env`. |
| 🎙️ **Audio Transcription** | Speech-to-text with Whisper, producing timestamped segments (`[HH:MM:SS]`). Local (Faster-Whisper) or cloud (Groq Whisper). |
| 🧠 **Analyst Agent** | Generates a structured executive summary (200–300 words), key points, and formal decisions. |
| ✅ **Task Agent** | Extracts action items with assignees, due dates and priorities, and flags unanswered questions. |
| 🧑‍⚖️ **Human-in-the-loop** | Every extracted task starts as `Draft` and must be reviewed to become `Validated`. |
| 💬 **Multi-Meeting RAG Chatbot** | Semantic search over all meetings (ChromaDB + `all-MiniLM-L6-v2`) with answers grounded strictly in context, citing meeting and timestamp. |
| 📹 **Integrated Video Rooms** | Jitsi Meet rooms generated automatically and shared via invitation emails. |
| 🔁 **Resilient LLM Layer** | Provider fallback (LLaMA 3.3 via Groq → Gemini) without touching business logic. |

---

## 🏗️ Architecture

Meeting Copilot follows a decoupled **Client–Server (SPA + REST API)** architecture with a strict separation of concerns.

```text
                ┌─────────────────────────────────┐
                │      React (Vite) SPA Client     │
                └────────────────┬────────────────┘
                                 │  REST (JSON) + JWT
                                 ▼
                ┌─────────────────────────────────┐
                │   Django REST Framework (DRF)    │
                │   Auth · Meetings · Actions · Ask │
                └───────┬─────────┬─────────┬─────┘
                        │         │         │
          ┌─────────────┘         │         └─────────────┐
          ▼                       ▼                       ▼
 ┌──────────────────┐   ┌──────────────────┐   ┌──────────────────┐
 │ PostgreSQL (ORM) │   │  Whisper (Audio) │   │ ChromaDB (Vector)│
 │ users, meetings, │   │  local / Groq    │   │ transcript chunks│
 │ actions, results │   └──────────────────┘   └──────────────────┘
 └──────────────────┘
          │
          ▼
 ┌──────────────────────────────────────────┐
 │  External services: Google OAuth2,       │
 │  Gmail API, Groq (LLaMA 3.3), Gemini,    │
 │  Jitsi Meet                              │
 └──────────────────────────────────────────┘
```

---

## 🔄 Processing Pipeline

```text
 Upload audio ──► Transcriber (Whisper) ──► Timestamped transcript
                                                    │
                                          [Django Signal: Observer]
                                                    │
                                                    ▼
                                      Supervisor (Mediator)
                                      ┌─────────┴─────────┐
                                      ▼                   ▼
                               Analyst Agent         Task Agent
                          (summary, decisions)   (actions, questions)
                                      │                   │
                                      └─────────┬─────────┘
                                                ▼
                                   PostgreSQL (structured data)
                                                +
                                   ChromaDB (embeddings for RAG)
                                                │
                                                ▼
                         Human validation (Draft → Validated) + RAG chatbot
```

---

## 🧩 Design Patterns (GoF)

The backend implements **5 Gang of Four design patterns**:

| # | Pattern | Implementation | Purpose |
|---|---|---|---|
| 1 | **Mediator** | `Supervisor` | Orchestrates the multi-agent workflow and execution order without coupling the agents to each other. |
| 2 | **Strategy** | `LLMStrategy`, `TranscriberStrategy` | Swaps algorithms at runtime (local Whisper, Groq Whisper, LLaMA 3.3, Gemini) without modifying business logic. |
| 3 | **Factory** | `AgentFactory`, `TranscriberFactory` | Centralizes creation of agents and transcription engines from environment configuration. |
| 4 | **Adapter** | `VectorStoreAdapter` | Wraps ChromaDB and LangChain behind a stable, unified semantic search interface. |
| 5 | **Observer** | Django Signals | Triggers automated tasks on transcript lifecycle events (event-driven design). |

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python, Django 6, Django REST Framework, SimpleJWT, django-cors-headers |
| **Database** | PostgreSQL (relational), ChromaDB (vector) |
| **AI & NLP** | LangChain, Faster-Whisper / OpenAI Whisper, Groq API (LLaMA 3.3), Gemini, `all-MiniLM-L6-v2` embeddings |
| **Frontend** | React (Vite), Axios, modular CSS (glassmorphism UI) |
| **Integrations** | Google Identity Services, Gmail REST API, Jitsi Meet |

---

## 📁 Project Structure

> Adjust folder names to match your repository.

```text
meeting-copilot/
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── config/              # Django settings, urls, wsgi/asgi
│   ├── accounts/            # Google OAuth2, JWT authentication
│   ├── meetings/            # Meetings, invitations, audio upload, signals
│   ├── agents/              # Supervisor, AnalystAgent, TaskAgent, AgentFactory
│   ├── transcription/       # TranscriberStrategy, TranscriberFactory
│   ├── rag/                 # VectorStoreAdapter, retrieval, /ask logic
│   └── llm/                 # LLMStrategy and provider implementations
├── frontend/
│   ├── package.json
│   └── src/                 # Pages, components, API client (Axios)
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL 14+
- A Google Cloud project with OAuth2 credentials (Gmail API enabled)
- A [Groq](https://console.groq.com/) API key
- `ffmpeg` installed (required for audio processing)

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/meeting-copilot.git
cd meeting-copilot
```

### 2. Backend (Django)

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

If you do not have a `requirements.txt`, install the dependencies manually:

```bash
pip install django djangorestframework djangorestframework-simplejwt \
            django-cors-headers psycopg2-binary faster-whisper groq \
            chromadb langchain-chroma langchain-huggingface requests python-dotenv
```

Create a `.env` file in `backend/` (see [Environment Variables](#-environment-variables)), then run:

```bash
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

The API is now available at `http://127.0.0.1:8000/api/`.

### 3. Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

Create a `.env` file in `frontend/`:

```env
VITE_API_URL=http://127.0.0.1:8000/api/
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

The app is now available at `http://localhost:5173`.

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `SECRET_KEY` | Django secret key |
| `DEBUG` | `True` in development, `False` in production |
| `DB_NAME` | PostgreSQL database name (e.g. `meeting_copilot_db`) |
| `DB_USER` | PostgreSQL user |
| `DB_PASSWORD` | PostgreSQL password |
| `DB_HOST` | Database host (e.g. `localhost`) |
| `DB_PORT` | Database port (e.g. `5432`) |
| `GOOGLE_CLIENT_ID` | Google OAuth2 client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth2 client secret |
| `GROQ_API_KEY` | Groq API key (LLaMA 3.3 / Whisper) |

### Frontend (`frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the REST API |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth2 client ID |

> ⚠️ Never commit `.env` files. Make sure they are listed in `.gitignore`.

---

## 📌 REST API Reference

All endpoints (except authentication) require a `Authorization: Bearer <JWT>` header.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/google/` | Google OAuth2 authentication and token exchange |
| `POST` | `/api/meetings/` | Create a meeting and dispatch email invitations |
| `GET` | `/api/meetings/` | List the authenticated user's meetings |
| `POST` | `/api/meetings/{id}/upload-audio/` | Upload a meeting recording (`.mp3`, `.wav`, `.m4a`) |
| `POST` | `/api/meetings/{id}/process/` | Trigger transcription and multi-agent analysis |
| `PATCH` | `/api/actions/{id}/` | Human validation of an extracted action item |
| `POST` | `/api/ask/` | Multi-meeting RAG query with source citations and timestamps |

**Example: RAG query**

```http
POST /api/ask/
Content-Type: application/json
Authorization: Bearer <token>

{
  "question": "What did we decide about the release date?"
}
```

---

## 🔒 Security

- Stateless **JWT** authentication (SimpleJWT) on all protected routes
- **OAuth2** delegation to Google: no user passwords stored
- Secrets loaded from environment variables, never hard-coded
- **CORS** restricted through `django-cors-headers`
- Per-user data isolation on meetings, actions and vector queries
- RAG answers constrained to retrieved context to reduce hallucinations

---

## 🗺️ Roadmap

- [ ] Docker & Docker Compose for one-command setup
- [ ] CI/CD pipeline (GitHub Actions: lint, tests, build)
- [ ] Asynchronous processing with Celery + Redis
- [ ] Speaker diarization
- [ ] Calendar integration (Google Calendar)
- [ ] Export of summaries and action items (PDF / Notion)
- [ ] Multilingual transcription and analysis

---

## 👩‍💻 Author

**Ilef Ben Amor**
- GitHub: [@ilefbenamor](https://github.com/ilefbenamor)
- LinkedIn: [ilef-ben-amor](https://linkedin.com/in/ilef-ben-amor)

---

## 📄 License

Academic project developed at **ISET Sousse** for the *Advanced MVC & Generative AI Software Engineering* module.