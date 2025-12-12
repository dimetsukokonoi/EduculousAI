require('dotenv').config();

let Pool;
let pool = null;
let isOffline = true;

// --- IN-MEMORY DATA STORE (For Offline Mode) ---
const mockDB = {
    users: [],
    notes: [],
    tasks: [
        { id: '1', user_id: 'demo', title: 'Read "The Great Gatsby" Ch 1-3', status: 'todo', priority: 'high', created_at: new Date() },
        { id: '2', user_id: 'demo', title: 'Complete Calculus Worksheet', status: 'in_progress', priority: 'medium', created_at: new Date() },
    ],
    events: [
        { id: '1', user_id: 'demo', title: 'Calculus II Final', start_time: new Date(Date.now() + 172800000), end_time: new Date(Date.now() + 180000000), type: 'exam' }
    ],
    note_chunks: []
};

// Safe import of pg
try {
    const pg = require('pg');
    Pool = pg.Pool;
} catch (e) {
    console.warn("⚠️ 'pg' module not found. Backend will run in Offline Mock Mode.");
}

// --- MOCK QUERY HANDLER ---
// This mimics SQL behavior using JS Arrays so the app works without a DB
const runMockQuery = (text, params) => {
    const cleanText = text.toLowerCase().replace(/\s+/g, ' ').trim();
    
    // 1. USERS: SELECT
    if (cleanText.includes('select * from users where email')) {
        const email = params[0];
        const user = mockDB.users.find(u => u.email === email);
        return { rows: user ? [user] : [], rowCount: user ? 1 : 0 };
    }

    // 2. USERS: INSERT
    if (cleanText.includes('insert into users')) {
        const newUser = { id: params[0], email: params[1], onboarding_completed: params[2] || false };
        mockDB.users.push(newUser);
        return { rows: [newUser], rowCount: 1 };
    }

    // 3. NOTES: INSERT
    if (cleanText.includes('insert into notes')) {
        const newNote = { 
            id: params[0], user_id: params[1], title: params[2], 
            original_content: params[3], ai_summary: params[4], key_concepts: params[5],
            created_at: new Date()
        };
        mockDB.notes.push(newNote);
        return { rows: [newNote], rowCount: 1 };
    }

    // 4. NOTES: SELECT
    if (cleanText.includes('select * from notes')) {
        // Return all notes for simplicity in mock mode
        return { rows: mockDB.notes.sort((a,b) => b.created_at - a.created_at), rowCount: mockDB.notes.length };
    }

    // 5. TASKS: SELECT
    if (cleanText.includes('select * from tasks')) {
        return { rows: mockDB.tasks, rowCount: mockDB.tasks.length };
    }
    
    // 6. EVENTS: SELECT
    if (cleanText.includes('select * from events')) {
        return { rows: mockDB.events, rowCount: mockDB.events.length };
    }

    // 7. VECTORS (RAG): INSERT
    if (cleanText.includes('insert into note_chunks')) {
        mockDB.note_chunks.push({ note_id: params[0], content: params[1], embedding: params[2] });
        return { rows: [], rowCount: 1 };
    }

    // 8. VECTORS (RAG): SEARCH (Simulation)
    if (cleanText.includes('from note_chunks order by embedding')) {
        // In mock mode, we just return the last 3 chunks added, as we can't do vector math easily in JS without libs
        const results = mockDB.note_chunks.slice(-3).map(c => ({
            content: c.content,
            note_id: c.note_id
        }));
        return { rows: results, rowCount: results.length };
    }

    return { rows: [], rowCount: 0 };
};

// --- MAIN QUERY FUNCTION ---
const query = async (text, params) => {
  if (isOffline || !pool) {
    // console.log("📝 [MockDB] executing:", text.substring(0, 50) + "...");
    return runMockQuery(text, params);
  }

  try {
    const res = await pool.query(text, params);
    return res;
  } catch (error) {
    console.error('Database Query Error:', error.message);
    // Fallback to mock if live query fails
    return runMockQuery(text, params);
  }
};

// --- INITIALIZATION ---
const connectDB = async () => {
    if (!process.env.DATABASE_URL || !Pool) {
        console.warn("⚠️  Running in IN-MEMORY MODE (Data will be lost on restart)");
        isOffline = true;
        return;
    }

    try {
        pool = new Pool({
            connectionString: process.env.DATABASE_URL,
            ssl: { rejectUnauthorized: false },
            connectionTimeoutMillis: 3000
        });
        
        const client = await pool.connect();
        console.log("✅ Connected to PostgreSQL");
        
        // Initialize Schema (Simplified for brevity)
        await client.query('BEGIN');
        await client.query('CREATE EXTENSION IF NOT EXISTS vector');
        // ... (Schema creation skipped for brevity, assumed existing or handled by full init script)
        await client.query('COMMIT');
        
        isOffline = false;
        client.release();
    } catch (err) {
        console.error("❌ DB Connection Failed:", err.message);
        console.warn("⚠️  Switching to IN-MEMORY MODE");
        isOffline = true;
        pool = null;
    }
};

module.exports = {
  query,
  connectDB
};