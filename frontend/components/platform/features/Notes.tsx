import React, { useState, useRef, useEffect } from 'react';
import { Theme } from '../../../types.ts';

interface Props { theme: Theme }

interface DetailedPoint {
    point: string;
    explanation: string;
}

interface ChatMessage {
    role: 'user' | 'model';
    text: string;
}

interface Note {
    id: string;
    title: string;
    ai_summary: string;
    key_concepts: string[]; // Parsed array
    detailed_analysis?: DetailedPoint[];
    type?: 'text' | 'video';
    created_at: string;
    chat_history?: ChatMessage[];
}

// Helper component for streaming text effect
const TypewriterText: React.FC<{ text: string, speed?: number, delay?: number }> = ({ text, speed = 10, delay = 0 }) => {
    const [displayedText, setDisplayedText] = useState('');
    const [started, setStarted] = useState(false);

    useEffect(() => {
        let timeoutId: any;
        
        // Initial delay before typing starts
        const startTimeout = setTimeout(() => {
            setStarted(true);
            let index = 0;
            const type = () => {
                if (index < text.length) {
                    setDisplayedText((prev) => prev + text.charAt(index));
                    index++;
                    timeoutId = setTimeout(type, speed);
                }
            };
            type();
        }, delay);

        return () => {
            clearTimeout(startTimeout);
            clearTimeout(timeoutId);
        };
    }, [text, speed, delay]);

    return <span>{displayedText}{!displayedText && !started ? '' : ''}</span>;
};

const Notes: React.FC<Props> = ({ theme }) => {
    const [mode, setMode] = useState<'view' | 'chat' | 'story'>('view');
    const [notes, setNotes] = useState<Note[]>([]);
    const [selectedNote, setSelectedNote] = useState<Note | null>(null);
    const [loading, setLoading] = useState(false);
    
    // Story Mode State
    const [storyText, setStoryText] = useState<string>('');
    const [storyLoading, setStoryLoading] = useState(false);

    // Chat Mode State
    const [chatInput, setChatInput] = useState('');
    const [chatLoading, setChatLoading] = useState(false);
    const [chatError, setChatError] = useState<string | null>(null);
    const chatEndRef = useRef<HTMLDivElement>(null);
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const userId = "demo-user-123";

    useEffect(() => {
        // Initial Mock Data to prevent empty state
        if (notes.length === 0) {
            setNotes([{
                id: 'demo-1',
                title: 'Quantum Mechanics Intro',
                ai_summary: 'An overview of wave-particle duality and the uncertainty principle.',
                key_concepts: ['Superposition', 'Entanglement', 'Wave Function'],
                detailed_analysis: [
                    { point: 'Wave-Particle Duality', explanation: 'Matter exhibits properties of both particles and waves.' },
                    { point: 'Heisenberg Uncertainty', explanation: 'Cannot know position and momentum simultaneously.' }
                ],
                created_at: new Date().toISOString(),
                chat_history: []
            }]);
        }
    }, []);

    // Scroll chat to bottom when history updates
    useEffect(() => {
        if (mode === 'chat' && chatEndRef.current) {
            chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [selectedNote?.chat_history, mode, chatLoading]);

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setLoading(true);
        
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('userId', userId);

            const res = await fetch('/api/notes/analyze', {
                method: 'POST',
                body: formData
            });

            if (!res.ok) throw new Error("Upload failed");

            const data = await res.json();
            
            const newNote: Note = {
                id: data.id,
                title: data.title,
                ai_summary: data.summary,
                key_concepts: data.key_concepts,
                detailed_analysis: data.detailed_analysis,
                type: data.type,
                created_at: new Date().toISOString(),
                chat_history: []
            };

            setNotes(prev => [newNote, ...prev]);
            setSelectedNote(newNote);
        } catch (e) {
            console.error("Analysis Error", e);
            alert("Could not analyze file. Please check your API Key and connection.");
        } finally {
            setLoading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const generateStory = async () => {
        if (!selectedNote) return;
        setStoryLoading(true);
        setStoryText('');
        
        try {
            const res = await fetch('/api/notes/story', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    noteContext: {
                        title: selectedNote.title,
                        summary: selectedNote.ai_summary,
                        key_concepts: selectedNote.key_concepts
                    }, 
                    genre: 'sci-fi' 
                })
            });
            
            if (!res.ok) throw new Error("Story gen failed");
            
            const data = await res.json();
            setStoryText(data.story);
        } catch (e) {
            console.error(e);
            alert("Failed to generate story.");
        } finally {
            setStoryLoading(false);
        }
    };

    const sendChatMessage = async () => {
        if (!selectedNote || !chatInput.trim() || chatLoading) return;
        
        const userMsg = chatInput;
        setChatInput('');
        setChatLoading(true);
        setChatError(null);

        // Optimistic update
        const newHistory: ChatMessage[] = [...(selectedNote.chat_history || []), { role: 'user', text: userMsg }];
        
        const updatedNote = { ...selectedNote, chat_history: newHistory };
        setNotes(prev => prev.map(n => n.id === selectedNote.id ? updatedNote : n));
        setSelectedNote(updatedNote);

        try {
            const res = await fetch('/api/notes/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: userMsg,
                    history: newHistory, // Send updated history
                    noteContext: {
                        title: selectedNote.title,
                        summary: selectedNote.ai_summary,
                        key_concepts: selectedNote.key_concepts,
                        detailed_analysis: selectedNote.detailed_analysis
                    }
                })
            });

            if (!res.ok) throw new Error("Failed to reach tutor");

            const data = await res.json();
            const aiMsg: ChatMessage = { role: 'model', text: data.reply };
            
            const finalHistory = [...newHistory, aiMsg];
            const finalNote = { ...selectedNote, chat_history: finalHistory };
            
            setNotes(prev => prev.map(n => n.id === selectedNote.id ? finalNote : n));
            setSelectedNote(finalNote);
        } catch (e: any) {
            console.error(e);
            setChatError("Connection interrupted. Please try again.");
        } finally {
            setChatLoading(false);
        }
    };

    const renderContent = () => {
        if (!selectedNote) return <div className="text-center opacity-50 mt-20 font-light tracking-widest">SELECT A FILE TO BEGIN</div>;

        if (mode === 'view') {
            return (
                <div className="max-w-4xl mx-auto animate-fade-in pb-10">
                    {/* Header */}
                    <div className="border-b border-white/10 pb-6 mb-8">
                        <div className="flex items-center gap-3 mb-2">
                             <span className="text-theme-secondary text-2xl">{selectedNote.type === 'video' ? '🎥' : '📄'}</span>
                             <h1 className="text-3xl font-light text-cream">{selectedNote.title}</h1>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {selectedNote.key_concepts.map((tag, i) => (
                                <span key={i} className="text-[10px] uppercase tracking-wider bg-white/5 px-2 py-1 rounded text-theme-secondary border border-theme-secondary/20">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>
                    
                    {/* Summary Section */}
                    <div className="mb-8 p-6 bg-gradient-to-r from-theme-secondary/10 to-transparent border-l-4 border-theme-secondary rounded-r-lg">
                        <h3 className="text-xs font-bold text-theme-secondary uppercase tracking-widest mb-3">AI Executive Summary</h3>
                        <p className="text-lg leading-relaxed text-cream/90 font-serif italic min-h-[60px]">
                            {/* Streaming Text Effect */}
                            <TypewriterText text={selectedNote.ai_summary} speed={5} />
                        </p>
                    </div>

                    {/* Detailed Analysis (Elaborate Points) */}
                    {selectedNote.detailed_analysis && selectedNote.detailed_analysis.length > 0 ? (
                        <div className="grid grid-cols-1 gap-6 mb-8">
                            <h3 className="text-xl font-light border-b border-white/5 pb-2">Deep Dive Analysis</h3>
                            {selectedNote.detailed_analysis.map((item, i) => (
                                <div key={i} className="bg-black/20 p-5 rounded-xl border border-white/5 hover:border-theme-secondary/30 transition-colors animate-fade-in" style={{animationDelay: `${i * 200}ms`}}>
                                    <div className="flex items-start gap-4">
                                        <span className="text-theme-secondary font-bold font-mono opacity-50">0{i+1}</span>
                                        <div className="flex-1">
                                            <h4 className="font-bold text-cream mb-2">{item.point}</h4>
                                            <p className="text-sm text-latte/70 leading-relaxed">
                                                {/* Streaming effect delayed for each card so they cascade down */}
                                                <TypewriterText text={item.explanation} speed={5} delay={i * 300 + 500} />
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center border border-dashed border-white/10 rounded-xl mb-8 opacity-50">
                            No deep analysis available for this file.
                        </div>
                    )}
                </div>
            );
        }

        if (mode === 'chat') {
            return (
                <div className="max-w-3xl mx-auto h-[600px] flex flex-col animate-fade-in">
                    <div className="text-center mb-6">
                        <h2 className="text-2xl font-serif text-theme-secondary">Tutor Interface</h2>
                        <p className="text-xs uppercase tracking-widest opacity-50">Asking about: {selectedNote.title}</p>
                    </div>

                    <div className="flex-1 overflow-y-auto bg-black/20 rounded-xl border border-white/5 p-6 mb-4 space-y-4">
                        {(!selectedNote.chat_history || selectedNote.chat_history.length === 0) && (
                            <div className="text-center text-white/30 text-sm mt-10 italic">
                                Ask me anything about this document...
                            </div>
                        )}
                        {selectedNote.chat_history?.map((msg, i) => (
                            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div 
                                    className={`max-w-[80%] p-4 rounded-xl text-sm leading-relaxed ${
                                        msg.role === 'user' 
                                            ? 'bg-theme-secondary text-theme-bg rounded-br-none font-medium' 
                                            : 'bg-white/10 text-cream rounded-bl-none border border-white/5'
                                    }`}
                                >
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                        {chatLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white/5 px-4 py-3 rounded-xl rounded-bl-none flex gap-1 items-center">
                                    <div className="w-1.5 h-1.5 bg-theme-secondary rounded-full animate-bounce"></div>
                                    <div className="w-1.5 h-1.5 bg-theme-secondary rounded-full animate-bounce delay-75"></div>
                                    <div className="w-1.5 h-1.5 bg-theme-secondary rounded-full animate-bounce delay-150"></div>
                                </div>
                            </div>
                        )}
                        {chatError && (
                            <div className="text-center text-red-400 text-xs mt-2 bg-red-900/20 p-2 rounded">
                                {chatError}
                            </div>
                        )}
                        <div ref={chatEndRef}></div>
                    </div>

                    <div className="flex gap-3">
                        <input 
                            type="text" 
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()}
                            placeholder="Ask a specific question..."
                            className="flex-1 bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-theme-secondary focus:bg-black/60 transition-all"
                            disabled={chatLoading}
                        />
                        <button 
                            onClick={sendChatMessage}
                            disabled={chatLoading || !chatInput.trim()}
                            className="px-6 py-3 bg-theme-secondary text-theme-bg font-bold uppercase text-xs tracking-wider rounded-lg hover:opacity-90 disabled:opacity-50 transition-all"
                        >
                            Send
                        </button>
                    </div>
                </div>
            );
        }
        
        if (mode === 'story') {
            return (
                <div className="max-w-2xl mx-auto text-center animate-fade-in">
                    <h2 className="text-3xl font-serif text-theme-secondary mb-2">Narrative Mode</h2>
                    <p className="text-xs uppercase tracking-widest opacity-50 mb-8">Conceptual Reinforcement Engine</p>
                    
                    {!storyText && !storyLoading && (
                        <div className="p-10 border border-dashed border-theme-secondary/30 rounded-xl bg-theme-secondary/5">
                            <p className="mb-6 opacity-70">Transform this knowledge into a narrative to leverage spatial memory.</p>
                            <button 
                                onClick={generateStory}
                                className="px-8 py-3 bg-theme-primary text-theme-bg font-bold uppercase tracking-widest rounded hover:shadow-[0_0_20px_rgba(var(--theme-primary-rgb),0.6)] transition-all"
                            >
                                ▶ Generate Story
                            </button>
                        </div>
                    )}

                    {storyLoading && (
                        <div className="flex flex-col items-center justify-center py-20 space-y-4">
                            <div className="w-12 h-12 border-4 border-theme-secondary border-t-transparent rounded-full animate-spin"></div>
                            <div className="text-xs animate-pulse text-theme-secondary">WEAVING NARRATIVE...</div>
                        </div>
                    )}

                    {storyText && (
                        <div className="text-left bg-[#1a0f0a] p-8 rounded-xl border border-theme-secondary/20 shadow-2xl relative overflow-hidden animate-zoom-in" style={{ animation: 'none' }}>
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-theme-primary to-theme-secondary"></div>
                            <div className="prose prose-invert prose-lg leading-loose font-serif text-cream">
                                {storyText.split('\n').map((para, i) => (
                                    <p key={i} className="mb-4">
                                        <TypewriterText text={para} speed={10} delay={i * 500} />
                                    </p>
                                ))}
                            </div>
                            <div className="mt-8 flex justify-center">
                                <button onClick={() => setStoryText('')} className="text-xs text-theme-secondary hover:text-white uppercase tracking-widest">
                                    ⟲ Regenerate
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            );
        }
        return null;
    };

    return (
        <div className="h-full grid grid-cols-[280px_1fr] gap-8 animate-fade-in">
            {/* Sidebar */}
            <div className="bg-theme-panel/30 backdrop-blur-md rounded-xl border border-theme-secondary/20 p-5 flex flex-col">
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    className="hidden" 
                    accept="image/*,.pdf,.txt,video/*"
                />
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    className="w-full py-4 mb-8 bg-theme-primary text-theme-bg font-bold text-xs uppercase tracking-[2px] rounded hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                    {loading ? <span className="animate-spin">⟳</span> : '↑ Upload (PDF/Video)'}
                </button>

                <div className="flex-1 overflow-y-auto pr-2 space-y-2 scrollbar-thin scrollbar-thumb-white/10">
                    {notes.map(note => (
                        <div 
                            key={note.id} 
                            onClick={() => { setSelectedNote(note); setMode('view'); }}
                            className={`p-3 rounded cursor-pointer transition-colors border-l-2 ${selectedNote?.id === note.id ? 'bg-theme-secondary/20 border-theme-secondary' : 'border-transparent hover:bg-white/5'}`}
                        >
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs">{note.type === 'video' ? '🎥' : '📄'}</span>
                                <span className="text-sm font-bold truncate">{note.title}</span>
                            </div>
                            <div className="text-[10px] opacity-50 truncate">{note.ai_summary.substring(0, 30)}...</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex flex-col gap-6">
                <div className="flex justify-between items-center bg-theme-panel/30 backdrop-blur p-2 rounded-lg border border-theme-secondary/10">
                    <div className="flex gap-2">
                        <button onClick={() => setMode('view')} className={`px-4 py-2 text-xs uppercase font-bold rounded transition-colors ${mode === 'view' ? 'bg-theme-secondary text-theme-bg' : 'text-white/60 hover:text-white'}`}>Analysis</button>
                        <button onClick={() => setMode('chat')} className={`px-4 py-2 text-xs uppercase font-bold rounded transition-colors ${mode === 'chat' ? 'bg-theme-secondary text-theme-bg' : 'text-white/60 hover:text-white'}`}>Tutor Chat</button>
                        <button onClick={() => setMode('story')} className={`px-4 py-2 text-xs uppercase font-bold rounded transition-colors ${mode === 'story' ? 'bg-theme-secondary text-theme-bg' : 'text-white/60 hover:text-white'}`}>Story Mode</button>
                    </div>
                    {loading && <div className="text-xs text-theme-secondary animate-pulse tracking-widest mr-4">GEMINI THINKING MODE ACTIVE...</div>}
                </div>

                <div className="flex-1 bg-black/40 rounded-xl border border-white/5 p-8 overflow-y-auto relative shadow-inner scrollbar-thin scrollbar-thumb-theme-secondary/20">
                   {renderContent()}
                </div>
            </div>
        </div>
    );
};

export default Notes;