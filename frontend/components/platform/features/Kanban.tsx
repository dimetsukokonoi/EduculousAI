import React, { useEffect, useState } from 'react';
import { Theme } from '../../../types.ts';

interface Props { theme: Theme }

interface Task {
    id: string;
    title: string;
    status: 'todo' | 'in_progress' | 'done';
    priority: 'low' | 'medium' | 'high';
    tag: 'Critical' | 'Study' | 'Personal' | 'General';
}

const Kanban: React.FC<Props> = ({ theme }) => {
    const [tasks, setTasks] = useState<Task[]>([
        { id: '1', title: 'Read "The Great Gatsby" Ch 1-3', status: 'todo', priority: 'high', tag: 'Study' },
        { id: '2', title: 'Complete Calculus Worksheet', status: 'in_progress', priority: 'medium', tag: 'Study' },
        { id: '3', title: 'Register for next semester', status: 'done', priority: 'low', tag: 'Critical' },
        { id: '4', title: 'Gym Session', status: 'todo', priority: 'low', tag: 'Personal' }
    ]);
    const [activeFilter, setActiveFilter] = useState('All');

    // Add Task State
    const [isAdding, setIsAdding] = useState(false);
    const [newTitle, setNewTitle] = useState('');

    // 1. Add Task Logic
    const saveTask = () => {
        if (!newTitle.trim()) {
            setIsAdding(false);
            return;
        }
        
        const newTask: Task = { 
            id: Date.now().toString(), 
            title: newTitle, 
            status: 'todo', 
            priority: 'medium', 
            tag: 'General' 
        };
        // Add to beginning of list
        setTasks(prev => [newTask, ...prev]);
        setNewTitle('');
        setIsAdding(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            saveTask();
        }
    };

    // 2. AI Split Task Logic
    const decomposeTask = async (taskId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const btn = e.target as HTMLButtonElement;
        const originalText = btn.innerText;
        
        // Prevent double clicks
        if (btn.innerText.includes('Thinking')) return;
        
        btn.innerText = "🧠 Thinking...";
        
        const parentTask = tasks.find(t => t.id === taskId);
        if (!parentTask) return;

        try {
            const res = await fetch('/api/tasks/decompose', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task: parentTask.title })
            });

            if (!res.ok) throw new Error("AI Failed");

            const data = await res.json();
            
            if (data.subtasks && Array.isArray(data.subtasks)) {
                const subtasks: Task[] = data.subtasks.map((st: string, idx: number) => ({
                    id: `${taskId}-${idx}`,
                    title: st,
                    status: 'todo',
                    priority: parentTask.priority,
                    tag: parentTask.tag
                }));
                
                // Add subtasks and remove original if desired, or just append
                // Here we append them to the top
                setTasks(prev => [...subtasks, ...prev]);
            }
        } catch (error) {
            console.error(error);
            alert("Could not split task.");
        } finally {
            btn.innerText = originalText;
        }
    };

    const filteredTasks = activeFilter === 'All' 
        ? tasks 
        : tasks.filter(t => t.tag === activeFilter || t.priority === activeFilter.toLowerCase());

    const columns = [
        { title: 'Pending', id: 'todo', color: 'border-red-500/50' },
        { title: 'Active', id: 'in_progress', color: 'border-yellow-500/50' },
        { title: 'Complete', id: 'done', color: 'border-green-500/50' }
    ];

    return (
        <div className="h-full flex flex-col animate-fade-in">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-4 justify-between items-center mb-8 bg-theme-panel/30 p-4 rounded-xl border border-theme-secondary/20 backdrop-blur-sm">
                <div className="flex gap-2">
                    {['All', 'Critical', 'Study', 'Personal'].map(filter => (
                        <button 
                            key={filter} 
                            onClick={() => setActiveFilter(filter)}
                            className={`
                                px-4 py-2 rounded-full border text-xs font-bold uppercase tracking-wider transition-all
                                ${activeFilter === filter 
                                    ? 'bg-theme-secondary text-theme-bg border-theme-secondary' 
                                    : 'border-theme-secondary/30 text-theme-text hover:bg-white/5'
                                }
                            `}
                        >
                            {filter}
                        </button>
                    ))}
                </div>
                <button 
                    onClick={() => setIsAdding(!isAdding)} 
                    className={`px-6 py-2 text-theme-bg text-sm font-bold uppercase tracking-widest rounded hover:shadow-[0_0_15px_rgba(var(--theme-secondary-rgb),0.4)] transition-all ${isAdding ? 'bg-red-500/80 hover:bg-red-500 text-white' : 'bg-theme-secondary'}`}
                >
                    {isAdding ? 'Cancel' : '+ New Objective'}
                </button>
            </div>

            {/* Board */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6 overflow-hidden">
                {columns.map(col => (
                    <div key={col.id} className={`flex flex-col h-full bg-black/20 rounded-xl overflow-hidden border-t-4 ${col.color} border-white/5`}>
                        <div className="p-4 bg-white/5 border-b border-white/5 flex justify-between items-center">
                            <h3 className="font-bold uppercase tracking-[3px] text-center text-xs text-theme-secondary">{col.title}</h3>
                            <span className="text-[10px] opacity-40">{filteredTasks.filter(t => t.status === col.id).length}</span>
                        </div>
                        
                        <div className="flex-1 p-4 overflow-y-auto space-y-3 scrollbar-hide">
                            {/* Input Form for Pending Column */}
                            {col.id === 'todo' && isAdding && (
                                <div className="bg-theme-secondary/10 p-4 rounded border border-theme-secondary animate-fade-in mb-4">
                                    <input 
                                        autoFocus
                                        value={newTitle}
                                        onChange={(e) => setNewTitle(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        placeholder="What needs to be done?"
                                        className="w-full bg-transparent border-b border-theme-secondary/50 text-sm p-1 mb-3 focus:border-theme-secondary outline-none text-theme-text placeholder-white/30"
                                    />
                                    <div className="flex justify-end gap-2">
                                        <button 
                                            onClick={saveTask} 
                                            className="px-3 py-1 bg-theme-secondary text-theme-bg text-[10px] font-bold uppercase rounded hover:opacity-80"
                                        >
                                            Save
                                        </button>
                                    </div>
                                </div>
                            )}

                            {filteredTasks.filter(t => t.status === col.id).map(task => (
                                <div 
                                    key={task.id} 
                                    className="group relative bg-theme-panel/60 p-4 rounded border border-white/5 hover:border-theme-secondary/50 transition-all hover:-translate-y-1 cursor-grab"
                                >
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex gap-2">
                                            <span className="text-[9px] font-bold bg-white/10 px-2 py-1 rounded text-theme-text/70 uppercase">
                                                {task.priority}
                                            </span>
                                            {task.tag && <span className="text-[9px] font-bold bg-theme-secondary/10 px-2 py-1 rounded text-theme-secondary uppercase">{task.tag}</span>}
                                        </div>
                                        {col.id === 'todo' && (
                                            <button 
                                                onClick={(e) => decomposeTask(task.id, e)}
                                                className="text-[10px] text-theme-primary hover:text-white transition-all flex items-center gap-1 opacity-50 group-hover:opacity-100 bg-white/5 px-2 py-0.5 rounded border border-white/10"
                                            >
                                                ⚡ AI Split
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-sm font-medium leading-snug">{task.title}</p>
                                </div>
                            ))}
                            
                            {filteredTasks.filter(t => t.status === col.id).length === 0 && !isAdding && (
                                <div className="h-20 flex items-center justify-center opacity-20 text-xs uppercase tracking-widest border-2 border-dashed border-white/10 rounded m-2">
                                    Empty
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Kanban;