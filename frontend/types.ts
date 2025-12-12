export type SectionId = 'home' | 'features' | 'pricing' | 'about' | 'resources' | 'contact';

export interface RoomConfig {
    name: string;
    camera: { x: number; y: number; z: number };
    lookAt: { x: number; y: number; z: number };
    ambientColor: number;
    pointLightColor: number;
}

export type RoomConfigs = Record<SectionId, RoomConfig>;

// New Types for the Platform
export type AppState = 'landing' | 'auth' | 'quiz' | 'persona-reveal' | 'dashboard';
export type Theme = 'atlas' | 'nova' | 'zen' | 'phoenix' | 'oracle';
export type DashboardView = 'calendar' | 'tasks' | 'notes' | 'settings' | 'mind-palace';

export interface Persona {
    id: Theme;
    name: string;
    title: string;
    description: string;
    color: string;
    icon: string;
}