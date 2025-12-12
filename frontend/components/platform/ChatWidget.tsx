import React, { useState, useRef, useEffect } from 'react';
import { Theme } from '../../types.ts';
import { PERSONAS } from '../../constants.ts';
import LiveVoiceAgent from './LiveVoiceAgent.tsx';
import { GoogleGenAI } from "@google/genai";

interface Props { theme: Theme }

interface Message {
    role: 'user' | 'model';
    text: string;
    sources?: { title: string; preview: string }[];
}

const ChatWidget: React.FC<Props> = ({ theme }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [liveMode, setLiveMode] = useState(false);
    
    const persona = PERSONAS.find(p => p.id === theme) || PERSONAS[0];

    const [messages, setMessages] = useState<Message[]>([
        { role: 'model', text: `Systems Online. I am ${persona.name}. Ready to assist with your learning objectives.` }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [messages, isOpen]);

    // Reset chat when theme changes to match persona
    useEffect(() => {
        setMessages([{ 
            role: 'model', 
            text: `Interface Updated. ${persona.name} active. ${persona.description}` 
        }]);
    }, [theme, persona]);

    const handleClear = () => {
        setMessages([{ 
            role: 'model', 
            text: `Context cleared. Ready for a new topic.` 
        }]);
    };

    const handleSend = async () => {
        if (!input.trim() || loading) return;

        const userMsg = input;
        setInput('');
        
        // Optimistic update
        const newHistory: Message[] = [...messages, { role: 'user', text: userMsg }];
        setMessages(newHistory);
        setLoading(true);

        try {
            // SAFE API KEY ACCESS (Browser Compatible)
            let apiKey = '';
            try {
                // @ts-ignore
                if (typeof process !== 'undefined' && process.env) apiKey = process.env.API_KEY;
            } catch(e) {}
            // @ts-ignore
            if (!apiKey && import.meta.env?.VITE_API_KEY) apiKey = import.meta.env.VITE_API_KEY;

            if (!apiKey) {
                // Demo fallback to prevent stuck state
                await new Promise(r => setTimeout(r, 1000));
                throw new Error("API Key not found. Please set VITE_API_KEY.");
            }

            const ai = new GoogleGenAI({ apiKey });

            // Prepare History: Filter out initial model greeting to avoid "User must come first" error
            // and format for SDK
            const contents = newHistory
                .filter((msg, index) => {
                    // Always keep user messages
                    if (msg.role === 'user') return true;
                    // Skip the very first message if it's from model (the system greeting)
                    return index > 0;
                })
                .map(m => ({
                    role: m.role,
                    parts: [{ text: m.text }]
                }));

            const response = await ai.models.generateContent({
                model: 'gemini-3-pro-preview',
                contents: contents,
                config: {
                    systemInstruction: `You are ${persona.name}, ${persona.title}. ${persona.description}. 
                    Your style is ${theme}. Keep answers helpful, concise, academic, and encouraging.`,
                    tools: [{ googleSearch: {} }] // Enable Grounding
                }
            });

            const replyText = response.text || "I'm thinking, but I couldn't generate a text response.";

            // Extract grounding sources if available
            let sources: { title: string; preview: string }[] = [];
            if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
                sources = response.candidates[0].groundingMetadata.groundingChunks
                    .filter((chunk: any) => chunk.web)
                    .map((chunk: any) => ({
                        title: chunk.web.title,
                        preview: chunk.web.uri
                    }));
            }
            
            setMessages(prev => [...prev, { 
                role: 'model', 
                text: replyText,
                sources: sources
            }]);

        } catch (error: any) {
            console.error("Chat Error:", error);
            setMessages(prev => [...prev, { 
                role: 'model', 
                text: `Connection Error: ${error.message || "Unable to reach Gemini Grid."}` 
            }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {liveMode && <LiveVoiceAgent onClose={() => setLiveMode(false)} />}
            
            <div className={`fixed bottom-6 right-6 z-[100] font-sans transition-all duration-300 ${isOpen ? 'w-[380px] h-[600px]' : 'w-auto h-auto'}`}>
                {!isOpen && (
                    <button 
                        onClick={() => setIsOpen(true)}
                        className="w-16 h-16 rounded-full bg-theme-primary text-theme-bg shadow-[0_0_30px_rgba(var(--theme-primary-rgb),0.5)] hover:scale-110 transition-transform flex items-center justify-center text-3xl animate-bounce border-2 border-theme-secondary z-50 group overflow-hidden relative"
                        style={{ backgroundColor: persona.color }}
                    >
                        <span className="relative z-10">💬</span>
                        <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
                    </button>
                )}

                {isOpen && (
                    <div className="w-full h-full flex flex-col theme-box shadow-2xl relative overflow-hidden bg-theme-panel/95 backdrop-blur-xl border-2 border-theme-secondary rounded-2xl animate-fade-in">
                        {/* Header */}
                        <div className="p-4 bg-theme-bg/80 border-b border-theme-secondary/50 flex justify-between items-center relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-theme-primary to-theme-secondary"></div>
                            
                            <div className="flex items-center gap-3 relative z-10">
                                <div className="text-2xl bg-white/10 p-1.5 rounded-lg">{persona.icon}</div>
                                <div>
                                    <div className="font-bold text-sm text-theme-text">{persona.name}</div>
                                    <div className="text-[10px] opacity-70 flex gap-2 items-center text-theme-text/80">
                                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                                        Gemini 3 Pro Online
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex gap-2 relative z-10">
                                <button 
                                    onClick={() => setLiveMode(true)}
                                    className="text-theme-secondary hover:text-white px-2 py-1 bg-white/5 hover:bg-white/10 rounded text-[10px] uppercase tracking-wider border border-white/10 transition-colors"
                                    title="Start Voice Mode"
                                >
                                    🎙️ Live
                                </button>
                                <button 
                                    onClick={handleClear}
                                    className="text-theme-text/50 hover:text-white px-2 py-1 hover:bg-white/10 rounded text-[10px]"
                                    title="Clear Chat"
                                >
                                    ↺
                                </button>
                                <button onClick={() => setIsOpen(false)} className="text-xl text-theme-text/50 hover:text-white px-1">×</button>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-black/20 scrollbar-thin scrollbar-thumb-theme-secondary/20">
                            {messages.map((msg, i) => (
                                <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-fade-in`}>
                                    <div className={`max-w-[85%] p-3.5 text-sm leading-relaxed shadow-sm ${
                                        msg.role === 'user' 
                                            ? 'bg-theme-secondary text-theme-bg rounded-2xl rounded-tr-none font-medium' 
                                            : 'bg-theme-bg border border-theme-secondary/30 rounded-2xl rounded-tl-none text-theme-text'
                                    }`}>
                                        {msg.text}
                                    </div>
                                    
                                    {/* Google Grounding Sources */}
                                    {msg.sources && msg.sources.length > 0 && (
                                        <div className="mt-2 text-[10px] bg-black/40 p-2.5 rounded-lg w-[85%] border border-white/10 backdrop-blur-sm ml-1">
                                            <div className="opacity-70 mb-1.5 uppercase tracking-wider font-bold text-theme-secondary flex items-center gap-1">
                                                <span>🔍</span> Verified Sources
                                            </div>
                                            <div className="flex flex-col gap-1.5">
                                                {msg.sources.map((s, idx) => (
                                                    <a 
                                                        key={idx} 
                                                        href={s.preview} 
                                                        target="_blank" 
                                                        rel="noopener noreferrer"
                                                        className="block bg-white/5 p-1.5 rounded truncate hover:bg-white/10 hover:text-theme-primary transition-colors border border-white/5 text-theme-text/80"
                                                    >
                                                       {s.title} <span className="opacity-30 text-[9px] ml-1">↗</span>
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                            {loading && (
                                <div className="flex items-center gap-2 text-xs opacity-50 p-2 ml-2">
                                    <div className="w-2 h-2 bg-theme-secondary rounded-full animate-bounce"></div>
                                    <div className="w-2 h-2 bg-theme-secondary rounded-full animate-bounce delay-75"></div>
                                    <div className="w-2 h-2 bg-theme-secondary rounded-full animate-bounce delay-150"></div>
                                    <span className="text-[10px] tracking-widest uppercase ml-1">Thinking...</span>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input */}
                        <div className="p-3 border-t border-theme-secondary/20 bg-theme-bg/80 backdrop-blur-md">
                            <div className="flex gap-2 items-center">
                                <input 
                                    type="text" 
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                    placeholder={`Ask ${persona.name} anything...`}
                                    className="flex-1 bg-black/30 border border-theme-secondary/30 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-theme-secondary focus:bg-black/50 transition-all text-theme-text placeholder-theme-text/30 shadow-inner"
                                />
                                <button 
                                    onClick={handleSend}
                                    disabled={loading || !input.trim()}
                                    className="bg-theme-secondary text-theme-bg w-10 h-10 rounded-xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center transition-all shadow-lg hover:shadow-theme-secondary/20"
                                >
                                    ➤
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};

export default ChatWidget;