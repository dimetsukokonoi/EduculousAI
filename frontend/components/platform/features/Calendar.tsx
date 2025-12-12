import React, { useState, useEffect } from 'react';
import { Theme } from '../../../types.ts';

interface Props { theme: Theme }

const Calendar: React.FC<Props> = ({ theme }) => {
    const days = Array.from({ length: 35 }, (_, i) => i + 1);
    const [thinking, setThinking] = useState(false);
    const [viewMode, setViewMode] = useState<'month' | 'today'>('month');
    const [events, setEvents] = useState<any[]>([]);
    
    // Add Event Form State
    const [isAdding, setIsAdding] = useState(false);
    const [addTitle, setAddTitle] = useState('');
    const [addDays, setAddDays] = useState('');

    // Initial Load
    useEffect(() => {
        setEvents([
            { id: '1', title: 'Calculus II Final', start: new Date(Date.now() + 172800000).toISOString(), type: 'Exam' },
            { id: '2', title: 'History Essay', start: new Date(Date.now() + 432000000).toISOString(), type: 'Assignment' },
            { id: '3', title: 'Physics Lab', start: new Date(Date.now() - 86400000).toISOString(), type: 'Lab' }
        ]);
    }, []);

    // 1. Generate Schedule Logic (Real AI)
    const generateDeepPlan = async () => {
        setThinking(true);
        try {
            const res = await fetch('/api/calendar/generate', { method: 'POST' });
            if (!res.ok) throw new Error("Failed");
            const data = await res.json();
            
            const newEvents = data.events.map((e: any) => ({
                ...e, 
                id: `ai-${Date.now()}-${Math.random()}`
            }));
            
            setEvents(prev => [...prev, ...newEvents]);
        } catch (e) {
            console.error(e);
            alert("Failed to generate schedule. Check API key.");
        } finally {
            setThinking(false);
        }
    };

    // 2. Save New Event Logic
    const saveNewEvent = () => {
        if (!addTitle.trim()) {
            setIsAdding(false);
            return;
        }
        
        const daysFromNow = parseInt(addDays) || 0;
        
        const newEvent = {
            id: `manual-${Date.now()}`,
            title: addTitle,
            type: 'Custom',
            start: new Date(Date.now() + (daysFromNow * 86400000)).toISOString()
        };
        
        setEvents(prev => [...prev, newEvent]);
        
        // Reset and close
        setAddTitle('');
        setAddDays('');
        setIsAdding(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            saveNewEvent();
        }
    };

    const filteredEvents = viewMode === 'today' 
        ? events.filter(e => {
            const d = new Date(e.start);
            const today = new Date();
            return d.getDate() === today.getDate() && d.getMonth() === today.getMonth();
        })
        : events;
    
    // Sort upcoming for the side panel
    const upcomingDeadlines = [...events]
        .filter(e => new Date(e.start) > new Date())
        .sort((a,b) => new Date(a.start).getTime() - new Date(b.start).getTime())
        .slice(0, 5);

    return (
        <div className="h-full flex flex-col animate-fade-in overflow-hidden">
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-8 overflow-hidden">
                
                {/* CALENDAR GRID */}
                <div className="flex flex-col h-full bg-[#1a0f0a]/40 backdrop-blur-sm border border-theme-secondary/20 relative shadow-2xl clip-card-gradient">
                    <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-theme-secondary to-transparent opacity-50"></div>
                    
                    <div className="p-6 border-b border-white/5 flex justify-between items-end bg-white/5">
                        <div>
                            <div className="text-[10px] uppercase tracking-[4px] text-theme-secondary mb-1">Current Cycle</div>
                            <h3 className="font-serif italic text-3xl text-theme-text">October 2024</h3>
                        </div>
                        <div className="flex gap-2">
                            <button 
                                onClick={() => setViewMode('today')}
                                className={`px-4 py-2 text-[10px] uppercase tracking-widest border border-white/10 transition-colors ${viewMode === 'today' ? 'bg-theme-secondary text-theme-bg font-bold' : 'hover:bg-white/5'}`}
                            >
                                Today
                            </button>
                            <button 
                                onClick={() => setViewMode('month')}
                                className={`px-4 py-2 text-[10px] uppercase tracking-widest border border-white/10 transition-colors ${viewMode === 'month' ? 'bg-theme-secondary text-theme-bg font-bold' : 'hover:bg-white/5'}`}
                            >
                                Month
                            </button>
                        </div>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto p-8">
                        {viewMode === 'today' ? (
                            <div className="p-10 text-center animate-fade-in">
                                <h4 className="text-xl mb-4">Today's Agenda</h4>
                                {filteredEvents.length === 0 ? (
                                    <div className="opacity-50 italic">No events scheduled for today.</div>
                                ) : (
                                    <div className="space-y-4">
                                        {filteredEvents.map(ev => (
                                            <div key={ev.id} className="p-4 bg-white/5 border border-white/10 flex justify-between items-center">
                                                <span className="font-bold">{ev.title}</span>
                                                <span className="text-theme-secondary text-sm">{new Date(ev.start).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-7 gap-4 mb-6 text-center">
                                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                                        <div key={d} className="text-[10px] font-bold uppercase tracking-[3px] text-theme-secondary opacity-60">{d}</div>
                                    ))}
                                </div>
                                <div className="grid grid-cols-7 gap-4 auto-rows-[minmax(100px,1fr)]">
                                    {days.map((d) => {
                                        const dateVal = d - 2;
                                        const isValidDate = dateVal > 0 && dateVal <= 31;
                                        const dayEvents = isValidDate ? events.filter(e => new Date(e.start).getDate() === dateVal) : [];
                                        const isToday = dateVal === new Date().getDate();

                                        return (
                                            <div 
                                                key={d} 
                                                className={`
                                                    relative p-2 min-h-[100px] border transition-colors
                                                    ${isToday ? 'bg-theme-secondary/10 border-theme-secondary/50' : 'bg-white/[0.02] border-white/5 hover:border-theme-secondary/30'}
                                                `}
                                            >
                                                <span className={`text-xs font-mono block mb-2 ${isToday ? 'text-theme-secondary font-bold' : 'opacity-30'}`}>
                                                    {isValidDate ? dateVal : ''}
                                                </span>
                                                <div className="space-y-1">
                                                    {dayEvents.map((ev, i) => (
                                                        <div key={i} className="text-[9px] bg-theme-panel text-theme-text px-1 py-1 border-l-2 border-theme-secondary truncate cursor-pointer hover:bg-white/10">
                                                            {ev.title}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* SIDEBAR TOOLS */}
                <div className="flex flex-col gap-6 overflow-y-auto pr-2">
                    <div className="relative overflow-hidden p-8 bg-gradient-to-b from-theme-panel/60 to-theme-bg/60 border border-theme-secondary/30 clip-btn-primary">
                        <div className="text-[10px] uppercase tracking-[3px] text-theme-secondary mb-2">Optimization</div>
                        <h3 className="text-2xl font-serif text-theme-text mb-4">Study Planner</h3>
                        <button 
                            onClick={generateDeepPlan}
                            disabled={thinking}
                            className="w-full py-4 bg-theme-secondary text-theme-bg text-xs font-bold uppercase tracking-[3px] hover:bg-theme-text hover:text-theme-bg disabled:opacity-50 transition-all flex justify-center items-center gap-2"
                        >
                            {thinking ? <span className="animate-spin">⟳</span> : 'Generate Schedule'}
                        </button>
                    </div>

                    <div className="flex-1 border border-white/10 p-6 bg-[#1a0f0a]/40 backdrop-blur-md relative">
                        <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/5">
                             <div className="text-xs uppercase tracking-[3px] text-theme-text font-bold">Deadlines</div>
                             <button 
                                onClick={() => setIsAdding(!isAdding)}
                                className={`text-[10px] px-3 py-1 rounded transition-colors ${isAdding ? 'bg-theme-secondary text-theme-bg' : 'bg-white/10 hover:bg-white/20'}`}
                             >
                                {isAdding ? 'Cancel' : '+ Add'}
                             </button>
                        </div>

                        {/* Inline Add Form */}
                        {isAdding && (
                            <div className="mb-6 p-4 bg-white/5 border border-theme-secondary/50 rounded animate-fade-in shadow-lg">
                                <input 
                                    autoFocus
                                    className="w-full bg-transparent border-b border-white/20 text-xs p-2 mb-3 focus:border-theme-secondary outline-none text-theme-text placeholder-white/30"
                                    placeholder="Event Title (e.g. Midterm)"
                                    value={addTitle}
                                    onChange={e => setAddTitle(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                />
                                <div className="flex gap-2">
                                    <input 
                                        type="number"
                                        className="w-1/2 bg-transparent border-b border-white/20 text-xs p-2 focus:border-theme-secondary outline-none text-theme-text placeholder-white/30"
                                        placeholder="Days"
                                        value={addDays}
                                        onChange={e => setAddDays(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                    />
                                    <button 
                                        onClick={saveNewEvent}
                                        className="flex-1 bg-theme-secondary text-theme-bg text-[10px] font-bold uppercase rounded hover:opacity-90 shadow-[0_0_10px_rgba(var(--theme-secondary-rgb),0.3)]"
                                    >
                                        Save
                                    </button>
                                </div>
                            </div>
                        )}
                        
                        <div className="space-y-3">
                            {upcomingDeadlines.map((item, i) => (
                                <div key={i} className="flex justify-between items-center p-3 bg-white/5 border-l-2 border-theme-secondary/50 hover:bg-white/10 transition-colors">
                                    <div>
                                        <div className="font-bold text-xs">{item.title}</div>
                                        <div className="text-[9px] opacity-50 uppercase">{item.type}</div>
                                    </div>
                                    <div className="text-right">
                                        <span className="block text-sm font-bold text-theme-secondary">
                                            {Math.ceil((new Date(item.start).getTime() - Date.now()) / 86400000)}d
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Calendar;