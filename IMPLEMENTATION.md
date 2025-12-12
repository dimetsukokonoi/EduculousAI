# TurboLearn AI - Technical Implementation Guide

This document outlines the architecture and feature implementation for the TurboLearn (PersonaLearn) platform.

## 1. System Architecture

*   **Frontend**: React 18 (Vite), Tailwind CSS, Three.js (Fiber/Drei), Google GenAI SDK.
*   **Backend**: Node.js (Express).
*   **Database**: PostgreSQL with `pgvector` extension (Hosted on Supabase/Neon).
*   **AI Models**: 
    *   `gemini-2.5-flash` (Summarization, Story Mode, JSON extraction)
    *   `gemini-3-pro-preview` (Complex Reasoning, RAG Chat)
    *   `text-embedding-004` (Vector Embeddings for RAG)
    *   `gemini-2.5-flash-native-audio` (Live Voice Agent)

---EduculousAi

## 2. Feature Implementation Detail

### A. Context-Aware RAG (The "Archives")
*   **Goal**: Chat with your specific notes.
*   **Flow**:
    1.  User uploads a file via `Notes.tsx`.
    2.  `server.js` (`/api/notes/analyze`) receives the file via `multer`.
    3.  Text is extracted (or OCR'd via Gemini Vision if image).
    4.  Text is split into 800-character chunks.
    5.  `text-embedding-004` converts chunks into 768-dimensional vectors.
    6.  Vectors are stored in the `note_chunks` table in Postgres.
    7.  When chatting (`ChatWidget.tsx`), the user query is embedded.
    8.  `pgvector` performs a cosine similarity search (`<=>`) to find the top 3 matching chunks.
    9.  These chunks are injected into the Gemini system prompt as "CONTEXT".

### B. Neural Persona System
*   **Goal**: AI personality matches the UI theme.
*   **Implementation**:
    *   `ChatWidget.tsx` passes the current active `theme` (e.g., 'atlas') to the backend.
    *   `server.js` contains a dictionary `PERSONA_PROMPTS`.
    *   Example Atlas Prompt: *"You are Atlas... Speak with astronomical metaphors."*
    *   This prompt is sent as the `systemInstruction` to the Gemini API.

### C. Story Mode
*   **Goal**: Convert notes into narratives for easier memorization.
*   **Implementation**:
    *   `Notes.tsx` has a "Story Mode" toggle.
    *   It calls `/api/notes/story` with the `noteId`.
    *   Backend fetches the `ai_summary` of the note.
    *   Backend prompts Gemini: *"Rewrite this study note as a Sci-Fi story..."*
    *   Result is streamed back to the frontend.

### D. Interactive Mind Palace
*   **Goal**: 3D visualization of knowledge.
*   **Implementation**:
    *   Uses `react-force-graph-3d`.
    *   Fetches real data from `/api/notes/:userId`.
    *   **Nodes**: Represent individual Notes and extracted "Key Concepts".
    *   **Links**: Connect Notes to their contained Concepts.
    *   Renders in a 3D HTML5 Canvas overlay.

### E. Live Voice Agent
*   **Goal**: Real-time tutoring.
*   **Implementation**:
    *   Uses `LiveVoiceAgent.tsx`.
    *   Connects via WebSockets to `gemini-2.5-flash-native-audio-preview`.
    *   Streams raw PCM audio (16kHz in, 24kHz out).
    *   Features a visualizer orb reactive to audio volume.

---

## 3. Database Setup (Online)

To make this app "Online", you must set up a PostgreSQL database.

**Step 1: Create Database**
1.  Go to [Supabase.com](https://supabase.com) or [Neon.tech](https://neon.tech) and create a free project.
2.  Get your **Connection String**. It looks like: `postgres://user:password@host:5432/dbname?sslmode=require`.

**Step 2: Backend Config**
1.  In the `backend/` folder, create a `.env` file:
    ```env
    API_KEY=your_google_gemini_api_key
    DATABASE_URL=your_postgres_connection_string
    PORT=3000
    ```

**Step 3: Enable Vector Extension**
1.  In your database's SQL Editor (on the Supabase/Neon dashboard), run:
    ```sql
    CREATE EXTENSION vector;
    ```
    *Note: The app attempts to do this automatically in `database.js`, but some providers require manual activation.*

**Step 4: Run**
1.  `cd backend` -> `node server.js`
2.  `cd frontend` -> `npm run dev`

---

## 4. Naming Conventions

The app uses thematic naming:
*   **Chronology** = Calendar / Schedule
*   **Objectives** = Tasks / Kanban
*   **Archives** = Notes / File Storage
*   **Mind Palace** = Knowledge Graph
*   **Configuration** = Settings / Theme Switcher
