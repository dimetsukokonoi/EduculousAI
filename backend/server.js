const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require("@google/genai");
const { v4: uuidv4 } = require('uuid');
const { connectDB, query } = require('./db/database');
const multer = require('multer');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Increase payload limit for large notes/videos
app.use(express.json({ limit: '50mb' })); 
app.use(cors());

// Configure Multer for file uploads
const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit for demo videos
});

// Health Check
app.get('/', (req, res) => res.send('TurboLearn Backend is ONLINE 🟢'));

// --- AI CONFIG ---
// Initialize AI client with process.env.API_KEY
let ai;
try {
    if (!process.env.API_KEY) {
        console.warn("⚠️ API_KEY is missing in environment variables.");
    }
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    console.log("✨ Gemini AI Capabilities Enabled");
} catch (e) {
    console.warn("⚠️ AI Init Error:", e.message);
}

// --- AUTH ---
app.post('/api/auth/login', async (req, res) => {
    const { email } = req.body;
    const safeEmail = email || "guest@turbolearn.ai";
    const mockUser = { id: "demo-user-" + Date.now(), email: safeEmail, theme: 'atlas' };
    res.json({ token: "valid-session", user: mockUser });
});

// --- QUIZ ANALYSIS (Onboarding) ---
app.post('/api/quiz/calculate-result', async (req, res) => {
    const { responses } = req.body;
    try {
        if (!ai) throw new Error("AI_OFFLINE");
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `
                Analyze these quiz answers to determine the best 'Persona' for a student.
                Answers indices: ${JSON.stringify(responses)}
                
                Question 1 options: ["Deep diving", "Visualizing", "Repetition", "Testing", "Connecting"]
                Question 2 options: ["Forgetting", "Boredom", "Anxiety", "Procrastination", "Context"]
                Question 3 options: ["Library", "Workshop", "Garden", "War Room", "Space Station"]

                Personas:
                - atlas (Scholar, detailed, text-heavy)
                - nova (Inventor, visual, diagrams)
                - zen (Monk, calm, minimal)
                - phoenix (Commander, challenge, strategy)
                - oracle (Seer, connecting dots, abstract)

                Return ONLY a JSON object: { "theme": "atlas" | "nova" | "zen" | "phoenix" | "oracle" }
            `,
            config: { responseMimeType: 'application/json' }
        });
        
        res.json(JSON.parse(response.text));
    } catch (e) {
        console.error("Quiz Error", e);
        res.json({ theme: 'atlas' }); // Fallback
    }
});

// --- CALENDAR GENERATION ---
app.post('/api/calendar/generate', async (req, res) => {
    try {
        if (!ai) throw new Error("AI_OFFLINE");
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Generate a realistic study schedule for a college student for the next 7 days.
            Include 3-5 specific academic events (Exams, Assignments, Study Sessions).
            Return JSON: 
            [
              { "title": "string", "start": "ISO_DATE_STRING", "type": "Exam" | "Assignment" | "Study" | "Lab" }
            ]
            Start dates should be relative to now (${new Date().toISOString()}).
            `,
            config: { responseMimeType: 'application/json' }
        });
        
        res.json({ events: JSON.parse(response.text) });
    } catch (e) {
        console.error("Calendar Error", e);
        res.status(500).json({ error: "Failed to generate" });
    }
});

// --- TASKS: AI DECOMPOSITION ---
app.post('/api/tasks/decompose', async (req, res) => {
    const { task } = req.body;
    try {
        if (!ai) throw new Error("AI_OFFLINE");
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Break down this study task into 2-4 concrete, actionable subtasks. 
            Task: "${task}"
            Return a JSON object with a property "subtasks" which is an array of strings.`,
            config: { responseMimeType: 'application/json' }
        });
        
        const data = JSON.parse(response.text);
        res.json({ subtasks: data.subtasks || [] });
    } catch (e) {
        console.error("Task Split Error:", e);
        res.status(500).json({ error: e.message });
    }
});

// --- NOTES: GET ALL (For Mind Palace) ---
app.get('/api/notes', async (req, res) => {
    // In a real app, query the DB. Here we return a mix of static + whatever matches context
    // This feeds the 3D Mind Palace with data
    const notes = [
        { 
            id: 'n1', 
            title: 'Quantum Physics', 
            summary: 'Wave-particle duality and Schrödinger equations.', 
            color: '#00ffff',
            shape: 'dodecahedron'
        },
        { 
            id: 'n2', 
            title: 'Organic Chemistry', 
            summary: 'Carbon structures and covalent bonding patterns.', 
            color: '#ff6b6b',
            shape: 'sphere'
        },
        { 
            id: 'n3', 
            title: 'Modern History', 
            summary: 'The industrial revolution and its global impact.', 
            color: '#ffd700',
            shape: 'box'
        }
    ];
    res.json(notes);
});

// --- NOTES ANALYSIS (Thinking Mode & Video Understanding) ---
app.post('/api/notes/analyze', upload.single('file'), async (req, res) => {
    const { userId } = req.body;
    const id = uuidv4();
    
    try {
        if (!ai) throw new Error("AI_OFFLINE");

        const mimeType = req.file ? req.file.mimetype : 'text/plain';
        const isVideo = mimeType.startsWith('video/');
        let promptParts = [];

        // 1. Prepare Content
        if (req.file) {
            promptParts.push({
                inlineData: {
                    mimeType: mimeType,
                    data: req.file.buffer.toString('base64')
                }
            });
        } else {
            promptParts.push({ text: req.body.content || "Sample Context" });
        }

        let model = 'gemini-2.5-flash';
        let config = { responseMimeType: 'application/json' };

        // 2. Select Model & Strategy
        if (isVideo) {
            // FEATURE: Video Understanding
            model = 'gemini-3-pro-preview'; // Best for multimodal
            promptParts.push({ text: `
                Analyze this video study material. 
                Return a JSON object with:
                - "topic": A short title.
                - "summary": A concise summary of the video content.
                - "key_concepts": An array of strings representing core topics.
                - "detailed_analysis": An array of objects, each with "point" (string) and "explanation" (string), covering the video in depth.
            `});
        } else {
            // FEATURE: Thinking Mode for Deep Text Analysis
            // gemini-2.5-flash supports thinkingConfig
            model = 'gemini-2.5-flash';
            config = {
                responseMimeType: 'application/json',
                thinkingConfig: { thinkingBudget: 1024 } // Moderate thinking budget for speed/quality balance
            };
            promptParts.push({ text: `
                You are an expert tutor. Perform a deep, elaborate analysis of this document.
                Think deeply about the implications, context, and core principles.
                
                Return a JSON object with:
                - "topic": A concise title.
                - "summary": A detailed synthesis of the material.
                - "key_concepts": An array of strings (max 5).
                - "detailed_analysis": An array of objects, each with "point" (string) and "explanation" (string), providing a comprehensive breakdown.
            `});
        }

        // 3. Generate
        console.log(`🧠 Analyzing ${isVideo ? 'Video' : 'Text'} with ${model}...`);
        const response = await ai.models.generateContent({
            model: model,
            contents: { parts: promptParts },
            config: config
        });

        const analysis = JSON.parse(response.text);

        res.json({
            id,
            title: analysis.topic,
            summary: analysis.summary,
            key_concepts: analysis.key_concepts,
            detailed_analysis: analysis.detailed_analysis, // Pass the elaborate points back
            type: isVideo ? 'video' : 'text'
        });

    } catch(err) { 
        console.error("Analysis Error:", err);
        // Fallback for Demo/Offline
        res.json({ 
            id: uuidv4(), 
            title: "Analysis Failed (Offline)", 
            summary: "Could not connect to Gemini Grid. " + err.message, 
            key_concepts: ["Error Handling", "Offline Mode"],
            detailed_analysis: [
                { point: "Connection Error", explanation: "Please check your API key or internet connection." }
            ]
        }); 
    }
});

// --- NOTES CHAT (Q&A on specific material) ---
app.post('/api/notes/chat', async (req, res) => {
    const { message, noteContext, history } = req.body;
    try {
        if (!ai) throw new Error("AI_OFFLINE");
        
        // Construct chat history for context
        let contents = [];
        
        // 1. Build history strictly following user/model alternation logic
        if (history && Array.isArray(history)) {
             contents = history
                .filter(msg => msg.role === 'user' || msg.role === 'model') // valid roles only
                .map(msg => ({
                    role: msg.role === 'model' ? 'model' : 'user',
                    parts: [{ text: msg.text }]
                }));
        }
        
        // 2. Add current message
        // If history exists, ensure we don't duplicate the last user message if frontend sent it in history
        let shouldAddMessage = true;
        if (contents.length > 0) {
            const lastMsg = contents[contents.length - 1];
            if (lastMsg.role === 'user' && lastMsg.parts[0].text === message) {
                shouldAddMessage = false;
            }
        }
        
        if (shouldAddMessage) {
            contents.push({ role: 'user', parts: [{ text: message }] });
        }

        // 3. Handle 'model' first restriction (Gemini usually expects User first)
        if (contents.length > 0 && contents[0].role === 'model') {
            contents.shift(); 
        }

        const contextMsg = `You are a dedicated tutor for these notes. CONTEXT: ${JSON.stringify(noteContext)}`;

        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview', // Upgraded to Pro for better reasoning
            contents: contents,
            config: {
                systemInstruction: contextMsg + "\nKeep answers concise, academic, and encouraging.",
            }
        });
        
        res.json({ reply: response.text || "I'm thinking, but I couldn't generate a response." });
    } catch (e) {
        console.error("Note Chat Error:", e);
        res.json({ reply: "I'm having trouble retrieving the note context right now. " + e.message });
    }
});

// --- STORY MODE (Creative Generation) ---
app.post('/api/notes/story', async (req, res) => {
    const { noteContext, genre } = req.body;
    try {
        if (!ai) throw new Error("AI_OFFLINE");
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', // Flash is great for fast creative tasks
            contents: `
                Context: ${JSON.stringify(noteContext)}
                Task: Turn this study material into a short, immersive ${genre || 'sci-fi'} story. 
                Use analogies from the subject matter to drive the plot.
                Keep it under 300 words.
            `
        });
        
        res.json({ story: response.text });
    } catch (e) {
        console.error("Story Error:", e);
        res.json({ story: "The neural link is down. Unable to weave the narrative at this time." });
    }
});

// --- CHAT WITH SEARCH GROUNDING ---
app.post('/api/chat', async (req, res) => {
    const { message, history, theme } = req.body;
    
    try {
        if (!ai) throw new Error("AI_OFFLINE");

        let contents = [];
        if (history && Array.isArray(history)) {
            contents = history
                .filter(m => m.role === 'user' || m.role === 'model')
                .map(m => ({
                    role: m.role === 'model' ? 'model' : 'user',
                    parts: [{ text: m.text }]
                }));
        } 

        // Add current message if needed
        let shouldAddMessage = true;
        if (contents.length > 0) {
            const lastMsg = contents[contents.length - 1];
            if (lastMsg.role === 'user' && lastMsg.parts[0].text === message) {
                shouldAddMessage = false;
            }
        }

        if (shouldAddMessage) {
            contents.push({ role: 'user', parts: [{ text: message }] });
        }

        // Validate first turn is user
        if (contents.length > 0 && contents[0].role === 'model') {
            contents.shift(); 
        }

        // FEATURE: General Chat using gemini-3-pro-preview
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: contents,
            config: {
                systemInstruction: `You are ${theme || 'Atlas'}, an intelligent AI tutor. Provide helpful, accurate, and concise answers to help the student learn.`,
                tools: [{ googleSearch: {} }] // Enable Grounding
            }
        });

        // Extract grounding sources if available
        let sources = [];
        if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
            sources = response.candidates[0].groundingMetadata.groundingChunks
                .filter(chunk => chunk.web)
                .map(chunk => ({
                    title: chunk.web.title,
                    preview: chunk.web.uri
                }));
        }

        const replyText = response.text || "I'm connected, but I didn't generate a text response.";

        res.json({ 
            reply: replyText, 
            sources: sources 
        });

    } catch (e) {
        console.error("Chat Error:", e);
        res.json({ reply: "I'm having trouble connecting to the global network. " + e.message, sources: [] });
    }
});

// --- SERVER ---
app.listen(port, '0.0.0.0', () => {
    console.log(`✅ TurboLearn Backend running on port ${port}`);
    connectDB().catch(e => console.log("Running in offline mode"));
});