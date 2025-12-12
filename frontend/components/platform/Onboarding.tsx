import React, { useState, useRef, useEffect } from 'react';
import { Theme } from '../../types.ts';
import { PERSONAS } from '../../constants.ts';
import { HorizonHeroSection } from '../ui/HorizonHeroSection.tsx';

interface OnboardingProps {
    onComplete: (theme: Theme) => void;
}

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
    const [step, setStep] = useState<'login' | 'quiz' | 'analyzing' | 'reveal'>('login');
    const [answers, setAnswers] = useState<number[]>([]);
    const [calculatedTheme, setCalculatedTheme] = useState<Theme>('atlas');
    const [userId, setUserId] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);

    // Refs to prevent double-execution
    const navigationHandled = useRef(false);
    const analysisHandled = useRef(false);

    useEffect(() => {
        if (step === 'analyzing') {
            console.log("🧠 Analyzing... (Connecting to Gemini)");
            analysisHandled.current = false;

            // Local Heuristic: Determines theme instantly if API is slow/offline
            // Based on Question 1: Learning Style
            const getHeuristicTheme = (): Theme => {
                const map: Theme[] = ['atlas', 'nova', 'zen', 'phoenix', 'oracle'];
                // Default to Atlas if index out of bounds, though it shouldn't be
                return map[answers[0]] || 'atlas';
            };

            const proceed = (theme: Theme) => {
                if (analysisHandled.current) return;
                analysisHandled.current = true;
                finalizeAnalysis(theme);
            };
            
            // 1. Safety Timeout: Force entry after 2 seconds max
            const safetyTimer = setTimeout(() => {
                console.log("⚠️ Analysis slow/offline - Using local heuristic");
                proceed(getHeuristicTheme());
            }, 2000);

            // 2. Attempt AI Analysis
            fetch('/api/quiz/calculate-result', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ userId, responses: answers }),
            })
            .then(res => {
                if (res.ok) return res.json();
                throw new Error("API failed");
            })
            .then(data => {
                clearTimeout(safetyTimer);
                if (data.theme) {
                    proceed(data.theme);
                } else {
                    proceed(getHeuristicTheme());
                }
            })
            .catch((e) => {
                console.warn("Analysis API failed. Falling back to Heuristic.", e);
                clearTimeout(safetyTimer);
                proceed(getHeuristicTheme());
            });

            return () => clearTimeout(safetyTimer);
        }
    }, [step]); // Only run when entering 'analyzing' state

    // Helper to safely transition state
    const finalizeAnalysis = (theme: Theme) => {
        setCalculatedTheme(theme);
        
        // Reduced delay for snappier UX (500ms instead of 1000ms)
        setTimeout(() => {
            setStep('reveal');
        }, 500);
    };

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (isLoading) return; // Prevent double clicks
        
        setIsLoading(true);
        navigationHandled.current = false;

        const proceed = (uid: string) => {
            if (navigationHandled.current) return;
            navigationHandled.current = true;
            setUserId(uid);
            setStep('quiz');
            setIsLoading(false);
        };

        // Safety Timeout: Force entry after 1.5s
        const safetyTimer = setTimeout(() => {
            console.log("⚠️ Login slow/offline - Forcing entry");
            proceed('offline-demo-user');
        }, 1500);

        // 1. Attempt Real Login
        fetch('/api/auth/login', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ email: "student@educulousai.com" }),
        })
        .then(res => {
            if (res.ok) return res.json();
            throw new Error("Auth failed");
        })
        .then(data => {
            clearTimeout(safetyTimer);
            proceed(data.user.id);
        })
        .catch((err) => {
            console.warn("Login API unreachable, using fallback:", err);
            // Safety timer will handle the proceed call
        });
    };

    const handleQuizAnswer = (optionIndex: number) => {
        const newAnswers = [...answers, optionIndex];
        setAnswers(newAnswers);
        
        if (newAnswers.length >= 3) {
            setStep('analyzing');
        }
    };

    const questions = [
        { q: "How do you prefer to learn new material?", options: ["Deep diving into text", "Visualizing diagrams", "Calm repetition", "Challenge/Testing", "Connecting concepts"] },
        { q: "What's your biggest study struggle?", options: ["Forgetting details", "Getting bored", "Stress/Anxiety", "Procrastination", "Understanding context"] },
        { q: "Pick a vibe:", options: ["Old Library", "Workshop", "Garden", "War Room", "Space Station"] }
    ];

    const currentQ = questions[Math.min(answers.length, questions.length - 1)];

    if (step === 'login') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-espresso relative z-50">
                <form onSubmit={handleLogin} className="w-[400px] p-10 bg-[#2c1810] border border-[#c9a66b] relative shadow-2xl">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#c9a66b] to-transparent"></div>
                    <h2 className="text-3xl font-light text-cream mb-8 text-center">Student Portal</h2>
                    
                    <div className="mb-4">
                        <input 
                            type="email" 
                            placeholder="Email" 
                            defaultValue="student@educulousai.com"
                            className="w-full bg-transparent border-b border-[#c9a66b] py-3 text-cream focus:outline-none placeholder:text-white/20" 
                            required 
                        />
                    </div>
                    
                    <div className="mb-8">
                        <input 
                            type="password" 
                            placeholder="Password" 
                            defaultValue="demo123"
                            className="w-full bg-transparent border-b border-[#c9a66b] py-3 text-cream focus:outline-none placeholder:text-white/20" 
                            required 
                        />
                    </div>

                    <button 
                        type="submit" 
                        disabled={isLoading}
                        className="w-full py-4 bg-[#c9a66b] text-espresso font-bold uppercase tracking-widest hover:bg-cream transition-colors clip-btn-primary mb-4 flex items-center justify-center gap-2"
                    >
                        {isLoading ? (
                            <>
                                <span className="animate-spin text-lg">⟳</span> Connecting...
                            </>
                        ) : (
                            'Enter System'
                        )}
                    </button>

                    <div className="text-center text-xs text-[#c9a66b]/60 uppercase tracking-widest cursor-pointer hover:text-white transition-colors" onClick={() => handleLogin({ preventDefault: () => {} } as any)}>
                        Demo Mode Active: Click to Enter
                    </div>
                </form>
            </div>
        );
    }

    if (step === 'quiz') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-espresso relative z-50 animate-fade-in">
                <div className="max-w-2xl w-full p-10 text-center">
                    <div className="text-[#c9a66b] uppercase tracking-[4px] mb-4">Calibration Protocol</div>
                    <h2 className="text-4xl text-cream mb-10 font-light">{currentQ.q}</h2>
                    <div className="grid grid-cols-1 gap-4">
                        {currentQ.options.map((opt, i) => (
                            <button key={i} onClick={() => handleQuizAnswer(i)} className="p-6 border border-[#c9a66b]/30 text-latte hover:bg-[#c9a66b] hover:text-espresso transition-all duration-300 text-left hover:scale-[1.02] transform">
                                {opt}
                            </button>
                        ))}
                    </div>
                    <div className="mt-8 flex gap-2 justify-center">
                        {[0, 1, 2].map(i => (
                            <div key={i} className={`h-1 w-10 transition-all duration-300 ${i < answers.length ? 'bg-[#c9a66b]' : 'bg-[#c9a66b]/20'}`}></div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (step === 'analyzing') {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-espresso z-50">
                <div className="w-20 h-20 border-4 border-t-[#c9a66b] border-r-[#c9a66b] border-b-transparent border-l-transparent rounded-full animate-spin mb-8"></div>
                <div className="text-xl text-cream tracking-widest animate-pulse">MATCHING NEURAL PATHWAYS...</div>
            </div>
        );
    }

    // Safely find persona, default to Atlas if not found
    const persona = PERSONAS.find(p => p.id === calculatedTheme) || PERSONAS[0];

    return (
        <div className="fixed inset-0 z-50 bg-black animate-fade-in">
            <HorizonHeroSection 
                title={persona.name} 
                subtitle={`Identity Confirmed: ${persona.title}. Welcome to your personal study dimension.`}
                onEnter={() => onComplete(calculatedTheme)}
            />
        </div>
    );
};

export default Onboarding;