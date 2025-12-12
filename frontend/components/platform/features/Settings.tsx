import React from 'react';
import { Theme, Persona } from '../../../types.ts';
import { PERSONAS } from '../../../constants.ts';

interface Props { 
    currentTheme: Theme;
    onThemeChange: (theme: Theme) => void;
}

const Settings: React.FC<Props> = ({ currentTheme, onThemeChange }) => {
    return (
        <div className="max-w-4xl mx-auto animate-fade-in pb-20">
            <h2 className="text-3xl font-light mb-8 flex items-center gap-3">
                <span className="text-theme-secondary">⚙️</span> System Configuration
            </h2>

            {/* Persona Selector */}
            <section className="mb-12">
                <h3 className="text-xl font-bold mb-6 border-b border-theme-secondary/20 pb-2">Neural Persona Interface</h3>
                <p className="text-sm opacity-70 mb-6">Select your preferred cognitive interface. This alters the visual environment and AI tutor personality.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {PERSONAS.map(p => (
                        <div 
                            key={p.id}
                            onClick={() => onThemeChange(p.id)}
                            className={`
                                cursor-pointer relative p-6 rounded-xl border transition-all duration-300
                                ${currentTheme === p.id 
                                    ? 'bg-theme-secondary/10 border-theme-secondary ring-1 ring-theme-secondary' 
                                    : 'bg-black/20 border-white/10 hover:bg-white/5 hover:border-white/30'
                                }
                            `}
                        >
                            <div className="text-4xl mb-4">{p.icon}</div>
                            <h4 className="text-lg font-bold mb-1" style={{ color: p.color }}>{p.name}</h4>
                            <div className="text-[10px] uppercase tracking-widest opacity-60 mb-3">{p.title}</div>
                            <p className="text-xs opacity-70 leading-relaxed">{p.description}</p>
                            
                            {currentTheme === p.id && (
                                <div className="absolute top-4 right-4 w-3 h-3 rounded-full bg-theme-secondary animate-pulse shadow-[0_0_10px_var(--theme-secondary)]"></div>
                            )}
                        </div>
                    ))}
                </div>
            </section>

            {/* Account Settings (Mock) */}
            <section>
                <h3 className="text-xl font-bold mb-6 border-b border-theme-secondary/20 pb-2">Account & Data</h3>
                <div className="bg-black/20 rounded-xl p-6 border border-white/5 space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="font-bold text-sm">Data Synchronization</div>
                            <div className="text-xs opacity-60">Backup notes and schedules to the cloud</div>
                        </div>
                        <div className="w-12 h-6 bg-theme-secondary/20 rounded-full p-1 cursor-pointer">
                            <div className="w-4 h-4 bg-theme-secondary rounded-full"></div>
                        </div>
                    </div>
                    
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="font-bold text-sm">Live Voice Model</div>
                            <div className="text-xs opacity-60">Currently using Gemini 2.5 Flash Native Audio</div>
                        </div>
                        <span className="text-xs px-2 py-1 bg-theme-primary/20 text-theme-primary rounded border border-theme-primary/30">Active</span>
                    </div>

                     <div className="flex items-center justify-between">
                        <div>
                            <div className="font-bold text-sm text-red-400">System Reset</div>
                            <div className="text-xs opacity-60">Clear all local storage and cache</div>
                        </div>
                        <button className="text-xs px-4 py-2 border border-red-500/30 text-red-400 rounded hover:bg-red-500/10">Execute</button>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Settings;