import React, { useState } from 'react';
import { DashboardView, Theme, Persona } from '../../types.ts';
import { PERSONAS } from '../../constants.ts';
import Calendar from './features/Calendar.tsx';
import Kanban from './features/Kanban.tsx';
import Notes from './features/Notes.tsx';
import Settings from './features/Settings.tsx';
import MindPalace from './features/MindPalace.tsx';
import ChatWidget from './ChatWidget.tsx';

interface DashboardProps {
    theme: Theme;
}

const Dashboard: React.FC<DashboardProps> = ({ theme: initialTheme }) => {
    const [view, setView] = useState<DashboardView>('calendar');
    const [theme, setTheme] = useState<Theme>(initialTheme);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    
    const persona = PERSONAS.find(p => p.id === theme) || PERSONAS[0];

    const renderView = () => {
        switch(view) {
            case 'calendar': return <Calendar theme={theme} />;
            case 'tasks': return <Kanban theme={theme} />;
            case 'notes': return <Notes theme={theme} />;
            case 'mind-palace': return <MindPalace theme={theme} />;
            case 'settings': return <Settings currentTheme={theme} onThemeChange={setTheme} />;
            default: return <div className="p-10">Feature coming soon...</div>;
        }
    };

    return (
        <div className={`min-h-screen bg-theme-bg text-theme-text font-sans flex overflow-hidden selection:bg-theme-secondary selection:text-theme-bg transition-colors duration-700`} data-theme={theme}>
            {/* Ambient Background matching Homepage */}
            <div className="absolute inset-0 pointer-events-none opacity-20 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]"></div>
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-theme-bg via-theme-panel/50 to-theme-bg opacity-80 z-0"></div>

            {/* Sidebar */}
            <aside 
                className={`relative z-50 h-full ${sidebarOpen ? 'w-[280px]' : 'w-[80px]'} bg-[#1a0f0a]/80 backdrop-blur-xl border-r border-white/10 flex flex-col transition-all duration-500`}
            >
                {/* Logo Area */}
                <div className="h-[90px] flex items-center px-6 border-b border-white/10 relative shrink-0">
                    <div className="flex items-center gap-4 w-full overflow-hidden">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-theme-secondary to-theme-primary flex items-center justify-center text-theme-bg font-bold shrink-0 shadow-[0_0_15px_rgba(var(--theme-secondary-rgb),0.3)]">
                            EA
                        </div>
                        <div className={`transition-opacity duration-300 ${sidebarOpen ? 'opacity-100' : 'opacity-0 hidden'}`}>
                            <div className="text-xl font-semibold text-cream leading-none tracking-tight">
                                Educulous<span className="text-theme-secondary"> AI</span>
                            </div>
                            <div className="text-[9px] uppercase tracking-[3px] opacity-50 mt-1">
                                System: {persona.name}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 py-8 px-4 flex flex-col gap-3 overflow-y-auto">
                    {[
                        { id: 'calendar', label: 'Chronology', icon: '📅' },
                        { id: 'tasks', label: 'Objectives', icon: '⚡' },
                        { id: 'notes', label: 'Archives', icon: '📜' },
                        { id: 'mind-palace', label: 'Mind Palace', icon: '🧠' },
                        { id: 'settings', label: 'Configuration', icon: '⚙️' }
                    ].map(item => (
                        <button
                            key={item.id}
                            onClick={() => setView(item.id as DashboardView)}
                            className={`
                                relative group flex items-center gap-4 p-3.5 transition-all duration-300
                                ${view === item.id 
                                    ? 'bg-theme-secondary text-theme-bg clip-btn-primary font-bold shadow-[0_0_20px_rgba(var(--theme-secondary-rgb),0.2)]' 
                                    : 'text-theme-text/60 hover:text-theme-secondary hover:bg-white/5 clip-btn-primary'
                                }
                            `}
                        >
                            <span className="text-xl relative z-10">{item.icon}</span>
                            {sidebarOpen && (
                                <span className="text-xs uppercase tracking-[2px] relative z-10 whitespace-nowrap">
                                    {item.label}
                                </span>
                            )}
                        </button>
                    ))}
                </nav>

                {/* Collapse Toggle */}
                <div className="p-4 border-t border-white/10 shrink-0">
                    <button 
                        onClick={() => setSidebarOpen(!sidebarOpen)} 
                        className="w-full py-3 flex items-center justify-center text-theme-secondary hover:text-white transition-colors opacity-70 hover:opacity-100 uppercase text-[10px] tracking-widest border border-white/5 hover:bg-white/5 clip-btn-primary"
                    >
                         {sidebarOpen ? '◀ Collapse' : '▶'}
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col h-screen overflow-hidden relative z-10">
                {/* Header */}
                <header className="h-[90px] border-b border-white/10 flex justify-between items-center px-8 bg-theme-bg/40 backdrop-blur-md shrink-0">
                    <div className="flex flex-col justify-center">
                        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[2px] opacity-60 mb-1">
                            <span>Dashboard</span> 
                            <span className="text-theme-secondary">/</span> 
                            <span className="text-theme-secondary">{view}</span>
                        </div>
                        <h1 className="text-3xl font-serif text-theme-text italic">
                            {view === 'calendar' && 'Temporal Planner'}
                            {view === 'tasks' && 'Mission Objectives'}
                            {view === 'notes' && 'Knowledge Archives'}
                            {view === 'mind-palace' && 'Spatial Memory Nexus'}
                            {view === 'settings' && 'System Configuration'}
                        </h1>
                    </div>
                    
                    <div className="flex items-center gap-6">
                        <div className="hidden md:flex flex-col items-end">
                            <span className="text-sm font-bold tracking-wide">Student Alpha</span>
                            <span className="text-[10px] opacity-60 uppercase tracking-widest text-theme-secondary">Level 4 Scholar</span>
                        </div>
                        <div className="w-11 h-11 rounded-full p-[2px] border border-theme-secondary/30 relative group cursor-pointer">
                            <div className="w-full h-full rounded-full overflow-hidden relative">
                                <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${theme}`} alt="User" className="w-full h-full object-cover filter grayscale group-hover:grayscale-0 transition-all" />
                            </div>
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#4ade80] rounded-full border-2 border-theme-bg"></div>
                        </div>
                    </div>
                </header>

                {/* Content View */}
                <div className="flex-1 overflow-y-auto p-6 md:p-10 relative scrollbar-thin scrollbar-thumb-theme-secondary/20 scrollbar-track-transparent">
                    {renderView()}
                </div>

                <ChatWidget theme={theme} />
            </main>
        </div>
    );
};

export default Dashboard;