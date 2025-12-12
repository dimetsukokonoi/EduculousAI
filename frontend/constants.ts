import { RoomConfigs, Persona } from './types.ts';

export const ROOM_CONFIGS: RoomConfigs = {
    home: {
        name: 'The Entrance',
        camera: { x: 0, y: 2, z: 8 },
        lookAt: { x: 0, y: 1, z: 0 },
        ambientColor: 0x2a1810,
        pointLightColor: 0xffaa55
    },
    features: {
        name: 'The Counter',
        camera: { x: -3, y: 2, z: 6 },
        lookAt: { x: 2, y: 1.5, z: 0 },
        ambientColor: 0x1a1510,
        pointLightColor: 0xffcc77
    },
    pricing: {
        name: 'The Private Table',
        camera: { x: 0, y: 3, z: 5 },
        lookAt: { x: 0, y: 0.5, z: 0 },
        ambientColor: 0x151015,
        pointLightColor: 0xffaa88
    },
    about: {
        name: 'The Lounge',
        camera: { x: 4, y: 1.5, z: 6 },
        lookAt: { x: -1, y: 1, z: 0 },
        ambientColor: 0x1a1515,
        pointLightColor: 0xff9966
    },
    resources: {
        name: 'The Library',
        camera: { x: 0, y: 2.5, z: 7 },
        lookAt: { x: 0, y: 2, z: -2 },
        ambientColor: 0x101520,
        pointLightColor: 0xffffcc
    },
    contact: {
        name: 'The Booth',
        camera: { x: 2, y: 1.8, z: 4 },
        lookAt: { x: -1, y: 1, z: 0 },
        ambientColor: 0x1a1210,
        pointLightColor: 0xffbb66
    }
};

export const COLORS = {
    espresso: 0x1a0f0a,
    darkRoast: 0x2c1810,
    coffee: 0x5c4033,
    mocha: 0x7a5c45,
    caramel: 0xc9a66b,
    latte: 0xd4b896,
    cream: 0xf4ece1,
    foam: 0xfdfbf7
};

export const PERSONAS: Persona[] = [
    {
        id: 'atlas',
        name: 'Atlas',
        title: 'The Scholar',
        description: 'Focuses on Spaced Repetition & Active Recall. Your knowledge observatory.',
        color: '#1a237e',
        icon: '🔭'
    },
    {
        id: 'nova',
        name: 'Nova',
        title: 'The Inventor',
        description: 'Uses Feynman Technique & Visualization. Let\'s build understanding together.',
        color: '#00bcd4',
        icon: '⚙️'
    },
    {
        id: 'zen',
        name: 'Zen',
        title: 'The Monk',
        description: 'Pomodoro & Mindfulness. Calm, focused, and steady progress.',
        color: '#8fbc8f',
        icon: '🎋'
    },
    {
        id: 'phoenix',
        name: 'Phoenix',
        title: 'The Commander',
        description: 'Interleaving & Challenge-based. Conquer your exams with strategy.',
        color: '#dc143c',
        icon: '🛡️'
    },
    {
        id: 'oracle',
        name: 'Oracle',
        title: 'The Seer',
        description: 'Elaborative Interrogation. Connecting dots across the infinite library.',
        color: '#9d00ff',
        icon: '🔮'
    }
];