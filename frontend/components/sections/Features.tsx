import React from 'react';
import { PERSONAS } from '../../constants.ts';

const Features: React.FC = () => {
  // Use colors from personas to style features
  const featuresList = [
      { id: 'transcripts', title: 'Smart Transcripts', icon: '📝', desc: 'Convert audio to structured notes instantly.', color: '#1a237e' },
      { id: 'flashcards', title: 'Neural Flashcards', icon: '🎴', desc: 'AI generates spaced repetition cards.', color: '#00bcd4' },
      { id: 'tutor', title: 'Gemini Live Tutor', icon: '🤖', desc: 'Real-time voice conversations with AI.', color: '#dc143c' },
      { id: 'search', title: 'Deep Grounding', icon: '🌍', desc: 'Fact-check study materials with Google.', color: '#8fbc8f' },
      { id: 'sync', title: 'Quantum Sync', icon: '☁️', desc: 'Seamless state across all devices.', color: '#c9a66b' },
  ];

  return (
    <section className="pt-[120px] px-[30px] pb-[80px] md:px-[80px] bg-espresso relative overflow-hidden">
      {/* Ambient Background matching Dashboard */}
      <div className="absolute inset-0 pointer-events-none opacity-20 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]"></div>
      
      <div className="flex justify-between items-end mb-20 pb-10 border-b border-[#c9a66b1a] relative z-10">
        <h2 className="text-[56px] font-light text-cream">
            The <span className="font-serif italic text-caramel">Menu</span>
        </h2>
        <span className="text-sm text-caramel tracking-[3px] uppercase hidden md:block border border-caramel/30 px-4 py-2 rounded-full">
            System Capabilities
        </span>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 relative z-10">
        {featuresList.map((f, i) => (
            <div 
                key={f.id}
                className="group relative h-[300px] p-8 transition-all duration-500 hover:-translate-y-2"
                style={{
                    background: `linear-gradient(145deg, rgba(20,20,20,0.8), rgba(44,24,16,0.3))`,
                    border: `1px solid rgba(255,255,255,0.05)`,
                    clipPath: 'polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px)'
                }}
            >
                {/* Hover Glow */}
                <div 
                    className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500" 
                    style={{ background: f.color }} 
                ></div>

                {/* Border Accent */}
                <div 
                    className="absolute top-0 left-0 w-full h-[2px] opacity-50"
                    style={{ background: f.color }}
                ></div>

                <div className="flex flex-col h-full justify-between relative z-10">
                    <div>
                        <div className="flex justify-between items-start mb-6">
                            <div 
                                className="w-14 h-14 rounded-lg flex items-center justify-center text-3xl shadow-lg"
                                style={{ background: `${f.color}22`, color: f.color }}
                            >
                                {f.icon}
                            </div>
                            <span className="text-[40px] font-bold opacity-10 leading-none">{`0${i+1}`}</span>
                        </div>
                        
                        <h3 className="text-2xl font-medium mb-3 text-cream group-hover:text-caramel transition-colors font-sans">
                            {f.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-latte opacity-70">
                            {f.desc}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-[2px] opacity-40 group-hover:opacity-100 transition-opacity" style={{ color: f.color }}>
                        <span>Explore Module</span>
                        <span>→</span>
                    </div>
                </div>
            </div>
        ))}
      </div>

      {/* Special "Pro" Feature Banner */}
      <div className="mt-16 p-1 relative overflow-hidden rounded-xl">
          <div className="absolute inset-0 bg-gradient-to-r from-caramel via-mocha to-caramel opacity-20 animate-pulse-slow"></div>
          <div className="relative bg-[#1a0f0a] rounded-lg p-10 flex flex-col md:flex-row items-center justify-between gap-8 border border-caramel/20">
              <div>
                  <h3 className="text-2xl text-cream font-serif italic mb-2">Powered by Gemini 2.5 Flash & Pro</h3>
                  <p className="text-latte opacity-70 max-w-lg">
                      Experience the next generation of multimodal learning. Upload images, diagrams, and hour-long lectures.
                  </p>
              </div>
              <div className="flex gap-4">
                 <span className="px-4 py-2 bg-white/5 border border-white/10 rounded text-xs uppercase tracking-wider text-caramel">1M+ Context Window</span>
                 <span className="px-4 py-2 bg-white/5 border border-white/10 rounded text-xs uppercase tracking-wider text-caramel">Native Audio</span>
              </div>
          </div>
      </div>
    </section>
  );
};

export default Features;