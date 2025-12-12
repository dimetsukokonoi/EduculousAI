// @ts-nocheck
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { CameraControls, OrbitControls, Text, Float, Grid, MeshTransmissionMaterial, Environment, Stars, Edges, Outlines } from '@react-three/drei';
import { create } from 'zustand';
import { Theme } from '../../../types.ts';

// --- Crash overlay (so "nothing shows" becomes debuggable) ---
const showCrash = (err: any) => {
    console.error("MindPalace Crash:", err);
};
window.addEventListener('error', (e) => showCrash(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => showCrash(e.reason));

// --- Utils ---
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const hslToHex = (h: number, s: number, l: number) => {
    const color = new THREE.Color().setHSL(h, s, l);
    return '#' + color.getHexString();
};

const hexToHsl = (hex: string) => {
    const color = new THREE.Color(hex);
    const hsl = { h: 0, s: 0, l: 0 };
    color.getHSL(hsl);
    return hsl;
};

// --- Procedural pattern texture cache ---
const PATTERN_CACHE = new Map();

const getPatternTexture = ({ type, c1, c2, c3, scale = 6 }: any) => {
    const key = JSON.stringify({ type, c1, c2, c3, scale });
    if (PATTERN_CACHE.has(key)) return PATTERN_CACHE.get(key);

    const canvas = document.createElement('canvas');
    const size = 128;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // base
    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, size, size);

    const drawNoise = () => {
        const img = ctx.getImageData(0, 0, size, size);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
            const n = (Math.random() * 0.25 + 0.75) * 255;
            d[i] = Math.min(255, d[i] * (n / 255));
            d[i + 1] = Math.min(255, d[i + 1] * (n / 255));
            d[i + 2] = Math.min(255, d[i + 2] * (n / 255));
        }
        ctx.putImageData(img, 0, 0);
    };

    if (type === 'gradient') {
        const grad = ctx.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0, c1);
        grad.addColorStop(1, c2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        // accent streaks
        ctx.globalAlpha = 0.25;
        ctx.strokeStyle = c3;
        ctx.lineWidth = 8;
        for (let i = -size; i < size * 2; i += 22) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i - size * 0.6, size);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }

    if (type === 'stripes') {
        ctx.fillStyle = c1;
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = c2;
        ctx.lineWidth = 10;
        for (let i = -size; i < size * 2; i += 20) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i - size, size);
            ctx.stroke();
        }
    }

    if (type === 'checker') {
        const step = 16;
        for (let y = 0; y < size; y += step) {
            for (let x = 0; x < size; x += step) {
                ctx.fillStyle = ((x / step + y / step) % 2 === 0) ? c1 : c2;
                ctx.fillRect(x, y, step, step);
            }
        }
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = c3;
        ctx.fillRect(0, 0, size, size);
        ctx.globalAlpha = 1;
    }

    if (type === 'dots') {
        ctx.fillStyle = c1;
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = c2;
        const step = 18;
        for (let y = 10; y < size; y += step) {
            for (let x = 10; x < size; x += step) {
                ctx.beginPath();
                ctx.arc(x, y, 5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = c3;
        ctx.fillRect(0, 0, size, size);
        ctx.globalAlpha = 1;
    }

    if (type === 'noise') {
        // subtle noisy paper feel
        ctx.fillStyle = c1;
        ctx.fillRect(0, 0, size, size);
        drawNoise();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = c2;
        ctx.fillRect(0, 0, size, size);
        ctx.globalAlpha = 1;
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(scale / 6, scale / 6);
    tex.anisotropy = 4;
    tex.needsUpdate = true;

    PATTERN_CACHE.set(key, tex);
    return tex;
};

// --- Room Themes ---
const ROOM_THEMES: any = {
    midnightCosmos: {
        name: "Midnight Cosmos",
        wallColor: "#0d0d1a",
        floorColor: "#080812",
        gridCellColor: "#6366f1",
        gridSectionColor: "#a855f7",
        ambientIntensity: 0.3,
        light1Color: "#818cf8",
        light2Color: "#c084fc",
        light3Color: "#f0abfc",
        fogColor: "#0a0a14",
        environment: "night",
        showStars: true
    },
    sunsetLounge: {
        name: "Sunset Lounge",
        wallColor: "#1a0f0f",
        floorColor: "#120a0a",
        gridCellColor: "#fb923c",
        gridSectionColor: "#f472b6",
        ambientIntensity: 0.45,
        light1Color: "#fb923c",
        light2Color: "#f472b6",
        light3Color: "#fbbf24",
        fogColor: "#0f0808",
        environment: "sunset",
        showStars: false
    },
    emeraldForest: {
        name: "Emerald Forest",
        wallColor: "#0a1a12",
        floorColor: "#06120c",
        gridCellColor: "#34d399",
        gridSectionColor: "#22d3d3",
        ambientIntensity: 0.4,
        light1Color: "#34d399",
        light2Color: "#2dd4bf",
        light3Color: "#a7f3d0",
        fogColor: "#050f0a",
        environment: "forest",
        showStars: false
    },
    auroraGallery: {
        name: "Aurora Gallery",
        wallColor: "#0c1320",
        floorColor: "#070b13",
        gridCellColor: "#4ecdc4",
        gridSectionColor: "#9b59b6",
        ambientIntensity: 0.35,
        light1Color: "#4ecdc4",
        light2Color: "#9b59b6",
        light3Color: "#ff6b6b",
        fogColor: "#080b14",
        environment: "warehouse",
        showStars: true
    },
    sakuraDream: {
        name: "Sakura Dream",
        wallColor: "#1a1018",
        floorColor: "#120b10",
        gridCellColor: "#f9a8d4",
        gridSectionColor: "#fdf2f8",
        ambientIntensity: 0.5,
        light1Color: "#fbcfe8",
        light2Color: "#f9a8d4",
        light3Color: "#fdf4ff",
        fogColor: "#0d080c",
        environment: "apartment",
        showStars: false
    },
    // Default fallback
    darkStudio: {
        name: "Dark Studio",
        wallColor: "#0d0d1a",
        floorColor: "#080812",
        gridCellColor: "#6366f1",
        gridSectionColor: "#a855f7",
        ambientIntensity: 0.3,
        light1Color: "#818cf8",
        light2Color: "#c084fc",
        light3Color: "#f0abfc",
        fogColor: "#0a0a14",
        environment: "night",
        showStars: true
    }
};

const ITEM_COLORS = [
    "#ff6b6b", "#4ecdc4", "#ffe66d", "#1a535c", "#f7fff7",
    "#ff00ff", "#00ffff", "#ff8c00", "#9b59b6", "#2ecc71",
    "#e74c3c", "#3498db", "#f39c12", "#1abc9c", "#e91e63"
];

const ITEM_SHAPES = ['box', 'sphere', 'dodecahedron', 'octahedron', 'torus', 'cone', 'image'];

const SHAPE_PRESETS: any = {
    star: [
        { x: 0, y: 2 }, { x: 0.5, y: 0.6 }, { x: 1.9, y: 0.6 }, { x: 0.8, y: -0.2 }, { x: 1.2, y: -1.6 },
        { x: 0, y: -0.8 }, { x: -1.2, y: -1.6 }, { x: -0.8, y: -0.2 }, { x: -1.9, y: 0.6 }, { x: -0.5, y: 0.6 }
    ],
    heart: [
        { x: 0, y: 1 }, { x: 0.2, y: 1.2 }, { x: 0.5, y: 1.2 }, { x: 1, y: 0.8 }, { x: 1.2, y: 0.2 },
        { x: 0, y: -1.5 }, { x: -1.2, y: 0.2 }, { x: -1, y: 0.8 }, { x: -0.5, y: 1.2 }, { x: -0.2, y: 1.2 }
    ],
    lightning: [
        { x: 0.2, y: 1.8 }, { x: -0.4, y: 0.2 }, { x: 0, y: 0.2 }, { x: -0.2, y: -0.2 }, { x: -0.6, y: -1.8 },
        { x: 0.6, y: -0.2 }, { x: 0.2, y: -0.2 }, { x: 0.6, y: 0.8 }
    ],
    gem: [
        { x: 1, y: 0.5 }, { x: 0.6, y: 1.5 }, { x: -0.6, y: 1.5 }, { x: -1, y: 0.5 }, { x: 0, y: -1.8 }
    ],
    ghost: [
        { x: 1, y: -1 }, { x: 1, y: 0.5 }, { x: 0.5, y: 1.5 }, { x: -0.5, y: 1.5 }, { x: -1, y: 0.5 }, { x: -1, y: -1 },
        { x: -0.6, y: -0.5 }, { x: -0.2, y: -1 }, { x: 0.2, y: -0.5 }, { x: 0.6, y: -1 }
    ]
};

// --- Zustand Store ---
interface MindPalaceState {
    rooms: any[];
    currentRoomId: string;
    activeItem: any | null;
    sidebarOpen: boolean;
    editingItem: any | null;
    isArrangeMode: boolean;
    setCurrentRoom: (roomId: string) => void;
    setActiveItem: (item: any) => void;
    setSidebarOpen: (open: boolean) => void;
    setEditingItem: (item: any) => void;
    setArrangeMode: (mode: boolean) => void;
    getCurrentRoom: () => any;
    addRoom: (name: string) => void;
    deleteRoom: (roomId: string) => void;
    updateRoomTheme: (roomId: string, theme: string) => void;
    updateRoomName: (roomId: string, name: string) => void;
    addItem: (roomId: string, item: any) => void;
    updateItem: (roomId: string, itemId: string, updates: any) => void;
    deleteItem: (roomId: string, itemId: string) => void;
}

const useStore = create<MindPalaceState>((set, get) => ({
    rooms: [
        {
            id: 'room-1',
            name: 'Biology Palace',
            theme: 'auroraGallery',
            items: [
                {
                    id: 'item-1',
                    name: "Nucleus",
                    metaphor: "The Control Center: Where all decisions are made and blueprints are stored.",
                    shape: "dodecahedron",
                    color: "#ff6b6b",
                    color2: "#ffe66d",
                    color3: "#4ecdc4",
                    colorMode: "gradient",
                    patternType: "gradient",
                    patternScale: 6,
                    materialPreset: "emissive",
                    emissiveIntensity: 0.7,
                    scale: 1.2,
                    roughness: 0.35,
                    metalness: 0.25,
                    floatSpeed: 1,
                    position: [0, 2, 0]
                },
                {
                    id: 'item-2',
                    name: "Mitochondria",
                    metaphor: "The Power Plant: Generating energy to keep the system running.",
                    shape: "box",
                    color: "#4ecdc4",
                    color2: "#9b59b6",
                    color3: "#f7fff7",
                    colorMode: "face",
                    patternType: "checker",
                    patternScale: 7,
                    materialPreset: "toon",
                    emissiveIntensity: 0.25,
                    scale: 1,
                    roughness: 0.8,
                    metalness: 0.0,
                    floatSpeed: 1.5,
                    position: [2.5, 1.5, 2]
                },
                {
                    id: 'item-3',
                    name: "Ribosome",
                    metaphor: "The Factory: Assembling raw materials into complex structures.",
                    shape: "sphere",
                    color: "#ffe66d",
                    color2: "#ff6b6b",
                    color3: "#1abc9c",
                    colorMode: "pattern",
                    patternType: "dots",
                    patternScale: 8,
                    materialPreset: "matte",
                    emissiveIntensity: 0.0,
                    scale: 0.9,
                    roughness: 0.95,
                    metalness: 0.0,
                    floatSpeed: 2.2,
                    position: [-2.5, 1.8, 1]
                }
            ]
        },
        {
            id: 'room-2',
            name: 'Ideas Lab',
            theme: 'midnightCosmos',
            items: [
                {
                    id: 'item-4',
                    name: "Innovation",
                    metaphor: "The spark that ignites new possibilities and breaks conventional thinking.",
                    shape: "octahedron",
                    color: "#ff00ff",
                    color2: "#00ffff",
                    color3: "#ffe66d",
                    colorMode: "gradient",
                    patternType: "gradient",
                    patternScale: 6,
                    materialPreset: "glass",
                    emissiveIntensity: 0.3,
                    scale: 1.4,
                    roughness: 0.1,
                    metalness: 0.8,
                    floatSpeed: 0.9,
                    position: [0, 2, 0]
                },
                {
                    id: 'item-5',
                    name: "Creativity",
                    metaphor: "The endless ocean of imagination where new worlds are born.",
                    shape: "torus",
                    color: "#00ffff",
                    color2: "#ff6b6b",
                    color3: "#9b59b6",
                    colorMode: "pattern",
                    patternType: "stripes",
                    patternScale: 7,
                    materialPreset: "metal",
                    emissiveIntensity: 0.15,
                    scale: 1.2,
                    roughness: 0.25,
                    metalness: 1.0,
                    floatSpeed: 1.1,
                    position: [3, 1.5, -1]
                }
            ]
        }
    ],
    currentRoomId: 'room-1',
    activeItem: null,
    sidebarOpen: true,
    editingItem: null,
    isArrangeMode: false,

    setCurrentRoom: (roomId) => set({ currentRoomId: roomId, activeItem: null }),
    setActiveItem: (item) => set({ activeItem: item }),
    setSidebarOpen: (open) => set({ sidebarOpen: open }),
    setEditingItem: (item) => set({ editingItem: item }),
    setArrangeMode: (mode) => set({ isArrangeMode: mode, activeItem: null }),

    getCurrentRoom: () => {
        const state = get();
        return state.rooms.find(r => r.id === state.currentRoomId);
    },

    addRoom: (name) => set((state) => ({
        rooms: [...state.rooms, {
            id: `room-${Date.now()}`,
            name,
            theme: 'darkStudio',
            items: []
        }]
    })),

    deleteRoom: (roomId) => set((state) => {
        if (state.rooms.length <= 1) return state;
        const newRooms = state.rooms.filter(r => r.id !== roomId);
        return {
            rooms: newRooms,
            currentRoomId: state.currentRoomId === roomId ? newRooms[0].id : state.currentRoomId
        };
    }),

    updateRoomTheme: (roomId, theme) => set((state) => ({
        rooms: state.rooms.map(r => r.id === roomId ? { ...r, theme } : r)
    })),

    updateRoomName: (roomId, name) => set((state) => ({
        rooms: state.rooms.map(r => r.id === roomId ? { ...r, name } : r)
    })),

    addItem: (roomId, item) => set((state) => ({
        rooms: state.rooms.map(r => r.id === roomId ? {
            ...r,
            items: [...r.items, { ...item, id: `item-${Date.now()}` }]
        } : r)
    })),

    updateItem: (roomId, itemId, updates) => set((state) => ({
        rooms: state.rooms.map(r => r.id === roomId ? {
            ...r,
            items: r.items.map(i => i.id === itemId ? { ...i, ...updates } : i)
        } : r)
    })),

    deleteItem: (roomId, itemId) => set((state) => ({
        rooms: state.rooms.map(r => r.id === roomId ? {
            ...r,
            items: r.items.filter(i => i.id !== itemId)
        } : r),
        activeItem: state.activeItem?.id === itemId ? null : state.activeItem
    })),
}));

// --- 3D Components ---
const Room = ({ theme }: { theme: string }) => {
    const themeConfig = ROOM_THEMES[theme] || ROOM_THEMES.darkStudio;

    return (
        <group>
            {/* Room Shell */}
            <mesh position={[0, 10, 0]} receiveShadow>
                <boxGeometry args={[50, 20, 50]} />
                <meshStandardMaterial
                    color={themeConfig.wallColor}
                    roughness={0.92}
                    metalness={0.0}
                    side={THREE.BackSide}
                />
            </mesh>

            {/* Floor plane (adds more “feel” than only a grid) */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
                <planeGeometry args={[50, 50]} />
                <meshStandardMaterial color={themeConfig.floorColor} roughness={0.95} metalness={0.05} />
            </mesh>

            <Grid
                position={[0, 0.03, 0]}
                args={[50, 50]}
                cellSize={1}
                cellThickness={0.45}
                cellColor={themeConfig.gridCellColor}
                sectionSize={5}
                sectionThickness={1.0}
                sectionColor={themeConfig.gridSectionColor}
                fadeDistance={28}
                fadeStrength={1}
                infiniteGrid
            />

            {themeConfig.showStars && (
                <Stars radius={60} depth={50} count={1400} factor={4} saturation={0} fade speed={1} />
            )}

            <ambientLight intensity={themeConfig.ambientIntensity} />
            <pointLight position={[12, 12, 12]} intensity={1.1} castShadow color={themeConfig.light1Color} />
            <pointLight position={[-12, 9, -12]} intensity={0.8} color={themeConfig.light2Color} />
            <pointLight position={[0, 14, -6]} intensity={0.6} color={themeConfig.light3Color} />

            <fog attach="fog" args={[themeConfig.fogColor, 10, 45]} />
        </group>
    );
};

const ItemGeometry = ({ shape, points }: any) => {
    const geometry = useMemo(() => {
        if (shape === 'custom' && points && points.length > 2) {
            const threeShape = new THREE.Shape();
            threeShape.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) threeShape.lineTo(points[i].x, points[i].y);
            threeShape.closePath();

            const extrudeSettings = {
                depth: 0.5,
                bevelEnabled: true,
                bevelSegments: 2,
                steps: 2,
                bevelSize: 0.08,
                bevelThickness: 0.08
            };
            const geo = new THREE.ExtrudeGeometry(threeShape, extrudeSettings);
            geo.rotateX(Math.PI / 2);
            // Center so rotation looks sane
            geo.center();
            return geo;
        }
        return null;
    }, [shape, points]);

    switch (shape) {
        case 'sphere': return <sphereGeometry args={[0.6, 28, 28]} />;
        case 'dodecahedron': return <dodecahedronGeometry args={[0.7, 0]} />;
        case 'octahedron': return <octahedronGeometry args={[0.7, 0]} />;
        case 'torus': return <torusGeometry args={[0.5, 0.2, 16, 32]} />;
        case 'cone': return <coneGeometry args={[0.5, 1, 28]} />;
        case 'custom':
            // IMPORTANT: when using a prebuilt BufferGeometry, attach it to the mesh as geometry
            return geometry ? <primitive object={geometry} attach="geometry" /> : <boxGeometry args={[1, 1, 1]} />;
        case 'image':
            // Image uses its own boxGeometry in renderImageCard
            return <boxGeometry args={[1, 1, 0.08]} />;
        default: return <boxGeometry args={[1, 1, 1]} />;
    }
};

const MiniBadge = ({ children, className = '' }: any) => (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${className}`}>{children}</span>
);

const MemoryItem = ({ item, onClick, isSelected, onDragStart, onDragEnd, isArrangeMode, roomId }: any) => {
    const meshRef = useRef<any>(null);
    const [hovered, setHover] = useState(false);
    const { updateItem } = useStore((state) => state);

    const scale = item.scale || 1;
    const floatSpeed = item.floatSpeed !== undefined ? item.floatSpeed : 1;
    const roughness = item.roughness !== undefined ? item.roughness : 0.25;
    const metalness = item.metalness !== undefined ? item.metalness : 0.2;
    const emissiveIntensity = item.emissiveIntensity !== undefined ? item.emissiveIntensity : 0.25;

    const position = item.position || [0, 2, 0];

    const color1 = item.color || '#ffffff';
    const color2 = item.color2 || '#111111';
    const color3 = item.color3 || '#ffffff';
    const colorMode = item.colorMode || 'single'; // single | gradient | pattern | face
    const patternType = item.patternType || 'gradient'; // gradient | stripes | checker | dots | noise
    const patternScale = item.patternScale !== undefined ? item.patternScale : 6;

    const materialPreset = item.materialPreset || 'glass'; // glass | standard | matte | metal | emissive | toon | unlit

    // --- Outline / contour options (Gemini-style look, merged safely) ---
    const outlineEnabled = item.outlineEnabled !== undefined ? item.outlineEnabled : true;
    const outlineMode = item.outlineMode || 'edges'; // edges | toon
    const outlineColor = item.outlineColor || '#0b0b0b';
    const outlineThickness = item.outlineThickness !== undefined ? item.outlineThickness : 0.02;

    const isCustomShape = item.shape === 'custom';
    const isImage = item.shape === 'image' && item.textureUrl;

    // Pattern map for multi-color
    const patternMap = useMemo(() => {
        if (colorMode === 'single') return null;
        if (colorMode === 'face') return null; // face handled only for box
        return getPatternTexture({
            type: (colorMode === 'gradient') ? 'gradient' : (patternType || 'gradient'),
            c1: color1,
            c2: color2,
            c3: color3,
            scale: patternScale
        });
    }, [colorMode, patternType, patternScale, color1, color2, color3]);

    // Image texture
    const [imageTex, setImageTex] = useState<THREE.Texture | null>(null);
    useEffect(() => {
        if (!isImage) {
            setImageTex(null);
            return;
        }
        const loader = new THREE.TextureLoader();
        loader.load(item.textureUrl, (t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
            t.needsUpdate = true;
            setImageTex(t);
        }, undefined, (err) => {
            console.error('Texture load failed', err);
        });
    }, [isImage, item.textureUrl]);

    useFrame((state, delta) => {
        if (!meshRef.current || isArrangeMode) return;
        if (floatSpeed <= 0) return;

        // gentle motion
        meshRef.current.rotation.y += delta * 0.35 * floatSpeed;
        if (!isCustomShape && !isImage) meshRef.current.rotation.x += delta * 0.18 * floatSpeed;
    });

    // IMPORTANT: allow camera rotate/zoom when starting interaction over an object.
    // We only capture pointer-down for Arrange Mode dragging.
    const handlePointerDown = (e: any) => {
        if (!isArrangeMode) return;
        e.stopPropagation();
        onDragStart(item.id, e.point);
    };

    // Click selects (camera zoom + bubble) without blocking drag-to-rotate.
    const handleClick = (e: any) => {
        if (isArrangeMode) return;
        e.stopPropagation();
        onClick(item, position);
    };

    const handleWheel = (e: any) => {
        // In view mode we do NOT stop propagation (so wheel zoom works everywhere).
        if (isArrangeMode && hovered) {
            e.stopPropagation();
            const delta = e.deltaY > 0 ? -0.2 : 0.2;
            const newY = clamp(position[1] + delta, 0.5, 8);
            updateItem(roomId, item.id, { position: [position[0], newY, position[2]] });
        }
    };

    const Wrapper = isArrangeMode ? React.Fragment : Float;
    // @ts-ignore
    const wrapperProps = isArrangeMode ? {} : { speed: floatSpeed * 2, rotationIntensity: isCustomShape || isImage ? 0.15 : 0.5, floatIntensity: 0.55 };

    const isActive = hovered || isSelected;

    // Material selection
    const renderSingleMaterial = () => {
        const map = patternMap || null;
        const wantsMap = !!map;
        const baseColor = wantsMap ? '#ffffff' : (isActive ? '#ffffff' : color1);

        // Keep highlight readable
        const emissive = new THREE.Color(isActive ? color1 : '#000000');

        if (materialPreset === 'unlit') {
            return (
                <meshBasicMaterial
                    color={baseColor}
                    map={map || undefined}
                    transparent={false}
                    toneMapped={false}
                />
            );
        }

        if (materialPreset === 'toon') {
            return (
                <meshToonMaterial
                    color={baseColor}
                    map={map || undefined}
                />
            );
        }

        if (materialPreset === 'matte') {
            return (
                <meshStandardMaterial
                    color={baseColor}
                    map={map || undefined}
                    roughness={0.95}
                    metalness={0.0}
                    emissive={emissive}
                    emissiveIntensity={isActive ? 0.35 : 0.0}
                />
            );
        }

        if (materialPreset === 'metal') {
            return (
                <meshStandardMaterial
                    color={baseColor}
                    map={map || undefined}
                    roughness={0.22}
                    metalness={1.0}
                    emissive={emissive}
                    emissiveIntensity={isActive ? 0.35 : 0.0}
                />
            );
        }

        if (materialPreset === 'emissive') {
            return (
                <meshStandardMaterial
                    color={baseColor}
                    map={map || undefined}
                    roughness={0.55}
                    metalness={0.1}
                    emissive={new THREE.Color(color1)}
                    emissiveIntensity={emissiveIntensity + (isActive ? 0.4 : 0)}
                    toneMapped={false}
                />
            );
        }

        if (materialPreset === 'glass') {
            // Transmission doesn’t support a map well; we keep it colorful via color1.
            return (
                <MeshTransmissionMaterial
                    backside
                    backsideThickness={1}
                    thickness={0.55}
                    roughness={roughness}
                    metalness={metalness}
                    transmission={1}
                    ior={1.4}
                    chromaticAberration={0.12}
                    color={isActive ? '#ffffff' : color1}
                    emissive={isActive ? color1 : '#000000'}
                    emissiveIntensity={isActive ? 0.6 : 0.0}
                    resolution={256}
                    samples={4}
                />
            );
        }

        // standard
        return (
            <meshStandardMaterial
                color={baseColor}
                map={map || undefined}
                roughness={roughness}
                metalness={metalness}
                emissive={emissive}
                emissiveIntensity={isActive ? 0.25 : 0.0}
            />
        );
    };

    const renderBoxFaceMaterials = () => {
        // 0 right,1 left,2 top,3 bottom,4 front,5 back
        const colors = [color1, color2, color3, color1, color2, color3];
        return colors.map((c, idx) => (
            <meshStandardMaterial
                key={idx}
                attach={`material-${idx}`}
                color={isActive ? '#ffffff' : c}
                roughness={materialPreset === 'metal' ? 0.25 : (materialPreset === 'matte' ? 0.95 : roughness)}
                metalness={materialPreset === 'metal' ? 1.0 : (materialPreset === 'matte' ? 0.0 : metalness)}
                emissive={isActive ? new THREE.Color(c) : new THREE.Color('#000000')}
                emissiveIntensity={isActive ? 0.25 : 0}
            />
        ));
    };

    const renderImageCard = () => {
        // A "flopped" PNG as-is, as a slightly thick 3D card.
        const aspect = item.imageAspectRatio || 1;
        const edgeColor = item.edgeColor || '#111111';

        // If texture isn't ready yet, show a fallback colored card.
        const has = !!imageTex;

        return (
            <>
                <boxGeometry args={[aspect, 1, 0.08]} />
                {/* sides */}
                <meshBasicMaterial attach="material-0" color={edgeColor} toneMapped={false} />
                <meshBasicMaterial attach="material-1" color={edgeColor} toneMapped={false} />
                <meshBasicMaterial attach="material-2" color={edgeColor} toneMapped={false} />
                <meshBasicMaterial attach="material-3" color={edgeColor} toneMapped={false} />
                {/* front/back */}
                <meshBasicMaterial
                    attach="material-4"
                    map={has ? imageTex : undefined}
                    color={has ? '#ffffff' : color1}
                    transparent
                    alphaTest={0.05}
                    toneMapped={false}
                />
                <meshBasicMaterial
                    attach="material-5"
                    map={has ? imageTex : undefined}
                    color={has ? '#ffffff' : color1}
                    transparent
                    alphaTest={0.05}
                    toneMapped={false}
                />
            </>
        );
    };

    const isFaceModeBox = (item.shape === 'box' && colorMode === 'face' && !isImage);

    return (
        // @ts-ignore
        <Wrapper {...wrapperProps}>
            <group position={position} scale={[scale, scale, scale]}>
                <mesh
                    ref={meshRef}
                    castShadow
                    receiveShadow
                    onPointerDown={handlePointerDown}
                    onClick={handleClick}
                    onPointerOver={() => { document.body.style.cursor = isArrangeMode ? 'move' : 'auto'; setHover(true); }}
                    onPointerOut={() => { document.body.style.cursor = 'auto'; setHover(false); }}
                    onWheel={handleWheel}
                >
                    {isImage ? (
                        renderImageCard()
                    ) : isFaceModeBox ? (
                        <>
                            <boxGeometry args={[1, 1, 1]} />
                            {renderBoxFaceMaterials()}
                        </>
                    ) : (
                        <>
                            <ItemGeometry shape={item.shape} points={item.points} />
                            {renderSingleMaterial()}
                        </>
                    )}

                    {/* Gemini-style contours (SAFE: never overwrites mesh geometry) */}
                    {outlineEnabled && (
                        outlineMode === 'toon' ? (
                            <Outlines thickness={outlineThickness} color={outlineColor} screenspace />
                        ) : (
                            <Edges
                                scale={1.01}
                                threshold={15}
                                color={outlineColor}
                            />
                        )
                    )}
                </mesh>

                <Text
                    position={[0, 1.5 + (isCustomShape || isImage ? 0.45 : 0), 0]}
                    fontSize={0.3}
                    color="white"
                    anchorX="center"
                    anchorY="middle"
                    outlineWidth={0.02}
                    outlineColor="#000000"
                >
                    {item.name}
                </Text>

                {isArrangeMode && (
                    <group>
                        <mesh position={[0, -0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                            <ringGeometry args={[0.8, 0.9, 32]} />
                            <meshBasicMaterial color="#4ecdc4" opacity={0.6} transparent side={THREE.DoubleSide} />
                        </mesh>
                        <mesh position={[0, 0, 0]}>
                            <cylinderGeometry args={[0.02, 0.02, position[1], 8]} />
                            <meshBasicMaterial color="#4ecdc4" opacity={0.25} transparent />
                        </mesh>
                    </group>
                )}
            </group>
        </Wrapper>
    );
};

const Scene = ({ room, onItemClick, activeItem, controlsRef }: any) => {
    const { isArrangeMode, updateItem } = useStore((state) => state);
    const themeConfig = ROOM_THEMES[room.theme] || ROOM_THEMES.darkStudio;

    const [draggedItemId, setDraggedItemId] = useState(null);

    // Initialize positions if missing
    useEffect(() => {
        room.items.forEach((item: any, i: number) => {
            if (!item.position) {
                const angle = (i / Math.max(room.items.length, 1)) * Math.PI * 2;
                const radius = 6;
                const x = Math.cos(angle) * radius;
                const z = Math.sin(angle) * radius;
                const y = 1.5 + (i % 3) * 0.5;
                updateItem(room.id, item.id, { position: [x, y, z] });
            }
        });
    }, [room.items.length, room.id]);

    const handleDragStart = (id: any) => {
        setDraggedItemId(id);
        if (controlsRef.current) controlsRef.current.enabled = false;
    };

    const handleDragEnd = () => {
        setDraggedItemId(null);
        if (controlsRef.current) controlsRef.current.enabled = true;
    };

    const handlePlaneMove = (e: any) => {
        if (!draggedItemId || !isArrangeMode) return;
        const point = e.point;
        const item = room.items.find((i: any) => i.id === draggedItemId);
        if (!item) return;
        const currentY = item.position ? item.position[1] : 2;
        updateItem(room.id, draggedItemId, { position: [point.x, currentY, point.z] });
    };

    const handleBackgroundClick = () => {
        if (isArrangeMode) return;
        onItemClick(null);
        if (controlsRef.current) {
            controlsRef.current.setLookAt(0, 10, 15, 0, 0, 0, true);
        }
    };

    return (
        <>
            <color attach="background" args={[themeConfig.fogColor]} />
            <Environment preset={themeConfig.environment} />

            <Room theme={room.theme} />

            {room.items.map((item: any) => (
                <MemoryItem
                    key={item.id}
                    item={item}
                    roomId={room.id}
                    onClick={(it: any, pos: any) => onItemClick(it, pos)}
                    isSelected={activeItem?.id === item.id}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    isArrangeMode={isArrangeMode}
                />
            ))}

            {isArrangeMode && (
                <mesh
                    rotation={[-Math.PI / 2, 0, 0]}
                    position={[0, 0, 0]}
                    onPointerMove={handlePlaneMove}
                    onPointerUp={handleDragEnd}
                    visible={false}
                >
                    <planeGeometry args={[100, 100]} />
                </mesh>
            )}

            {!isArrangeMode && (
                <mesh
                    rotation={[-Math.PI / 2, 0, 0]}
                    position={[0, 0, 0]}
                    onClick={handleBackgroundClick}
                    visible={false}
                >
                    <planeGeometry args={[100, 100]} />
                </mesh>
            )}

            <CameraControls
                ref={controlsRef}
                minPolarAngle={0}
                maxPolarAngle={Math.PI / 2 - 0.1}
                maxDistance={22}
                minDistance={2}
            />
        </>
    );
};

// --- UI Components ---

const PreviewModel = ({ draft }: any) => {
    // draft: {shape, points, color/color2/color3, colorMode, patternType, patternScale, materialPreset, roughness, metalness, emissiveIntensity, outlineEnabled, outlineMode, outlineColor, outlineThickness, textureUrl, imageAspectRatio, edgeColor}
    const scale = draft.scale || 1;

    // Reuse the same pattern generator logic as main scene
    const color1 = draft.color || '#ffffff';
    const color2 = draft.color2 || '#111111';
    const color3 = draft.color3 || '#ffffff';
    const colorMode = draft.colorMode || 'single';
    const patternType = draft.patternType || 'gradient';
    const patternScale = draft.patternScale ?? 6;

    const roughness = draft.roughness ?? 0.25;
    const metalness = draft.metalness ?? 0.2;
    const emissiveIntensity = draft.emissiveIntensity ?? 0.25;
    const materialPreset = draft.materialPreset || 'glass';

    const outlineEnabled = draft.outlineEnabled ?? true;
    const outlineMode = draft.outlineMode || 'edges';
    const outlineColor = draft.outlineColor || '#0b0b0b';
    const outlineThickness = draft.outlineThickness ?? 0.02;

    const isCustom = draft.shape === 'custom' && Array.isArray(draft.points) && draft.points.length > 2;
    const isImage = draft.shape === 'image' && !!draft.textureUrl;

    const patternMap = useMemo(() => {
        if (colorMode === 'single') return null;
        if (colorMode === 'face') return null;
        return getPatternTexture({
            type: (colorMode === 'gradient') ? 'gradient' : (patternType || 'gradient'),
            c1: color1,
            c2: color2,
            c3: color3,
            scale: patternScale
        });
    }, [colorMode, patternType, patternScale, color1, color2, color3]);

    const [imageTex, setImageTex] = useState<THREE.Texture | null>(null);
    useEffect(() => {
        if (!isImage) { setImageTex(null); return; }
        const loader = new THREE.TextureLoader();
        loader.load(draft.textureUrl, (t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
            t.needsUpdate = true;
            setImageTex(t);
        }, undefined, () => setImageTex(null));
    }, [isImage, draft.textureUrl]);

    const customGeo = useMemo(() => {
        if (!isCustom) return null;
        const threeShape = new THREE.Shape();
        threeShape.moveTo(draft.points[0].x, draft.points[0].y);
        for (let i = 1; i < draft.points.length; i++) threeShape.lineTo(draft.points[i].x, draft.points[i].y);
        threeShape.closePath();
        const geo = new THREE.ExtrudeGeometry(threeShape, {
            depth: 0.5,
            bevelEnabled: true,
            bevelSegments: 2,
            steps: 2,
            bevelSize: 0.08,
            bevelThickness: 0.08
        });
        geo.rotateX(Math.PI / 2);
        geo.center();
        return geo;
    }, [isCustom, draft.points]);

    const renderSingleMaterial = () => {
        const map = patternMap || null;
        const wantsMap = !!map;
        const baseColor = wantsMap ? '#ffffff' : color1;

        if (materialPreset === 'unlit') {
            return <meshBasicMaterial color={baseColor} map={map || undefined} toneMapped={false} />;
        }

        if (materialPreset === 'toon') {
            return <meshToonMaterial color={baseColor} map={map || undefined} />;
        }

        if (materialPreset === 'matte') {
            return <meshStandardMaterial color={baseColor} map={map || undefined} roughness={0.95} metalness={0.0} />;
        }

        if (materialPreset === 'metal') {
            return <meshStandardMaterial color={baseColor} map={map || undefined} roughness={0.22} metalness={1.0} />;
        }

        if (materialPreset === 'emissive') {
            return (
                <meshStandardMaterial
                    color={baseColor}
                    map={map || undefined}
                    roughness={0.55}
                    metalness={0.1}
                    emissive={new THREE.Color(color1)}
                    emissiveIntensity={emissiveIntensity}
                    toneMapped={false}
                />
            );
        }

        if (materialPreset === 'glass') {
            return (
                <MeshTransmissionMaterial
                    backside
                    backsideThickness={1}
                    thickness={0.55}
                    roughness={roughness}
                    metalness={metalness}
                    transmission={1}
                    ior={1.4}
                    chromaticAberration={0.12}
                    color={color1}
                    emissive={'#000000'}
                    emissiveIntensity={0}
                    resolution={256}
                    samples={4}
                />
            );
        }

        return <meshStandardMaterial color={baseColor} map={map || undefined} roughness={roughness} metalness={metalness} />;
    };

    const renderBoxFaceMaterials = () => {
        const cols = [color1, color2, color3, color1, color2, color3];
        return cols.map((c, idx) => (
            <meshStandardMaterial
                key={idx}
                attach={`material-${idx}`}
                color={c}
                roughness={materialPreset === 'metal' ? 0.25 : (materialPreset === 'matte' ? 0.95 : roughness)}
                metalness={materialPreset === 'metal' ? 1.0 : (materialPreset === 'matte' ? 0.0 : metalness)}
            />
        ));
    };

    const renderImageCard = () => {
        const aspect = draft.imageAspectRatio || 1;
        const edgeColor = draft.edgeColor || '#111111';
        const has = !!imageTex;
        return (
            <>
                <boxGeometry args={[aspect, 1, 0.08]} />
                <meshBasicMaterial attach="material-0" color={edgeColor} toneMapped={false} />
                <meshBasicMaterial attach="material-1" color={edgeColor} toneMapped={false} />
                <meshBasicMaterial attach="material-2" color={edgeColor} toneMapped={false} />
                <meshBasicMaterial attach="material-3" color={edgeColor} toneMapped={false} />
                <meshBasicMaterial attach="material-4" map={has ? imageTex : undefined} color={has ? '#ffffff' : color1} transparent alphaTest={0.05} toneMapped={false} />
                <meshBasicMaterial attach="material-5" map={has ? imageTex : undefined} color={has ? '#ffffff' : color1} transparent alphaTest={0.05} toneMapped={false} />
            </>
        );
    };

    const isFaceModeBox = (draft.shape === 'box' && colorMode === 'face' && !isImage);

    return (
        <group scale={[scale, scale, scale]}>
            <mesh castShadow receiveShadow>
                {isImage ? (
                    renderImageCard()
                ) : isFaceModeBox ? (
                    <>
                        <boxGeometry args={[1, 1, 1]} />
                        {renderBoxFaceMaterials()}
                    </>
                ) : (
                    <>
                        {isCustom && customGeo ? (
                            <primitive object={customGeo} attach="geometry" />
                        ) : (
                            <ItemGeometry shape={draft.shape} points={draft.points} />
                        )}
                        {renderSingleMaterial()}
                    </>
                )}

                {outlineEnabled && (
                    outlineMode === 'toon' ? (
                        <Outlines thickness={outlineThickness} color={outlineColor} screenspace />
                    ) : (
                        <Edges scale={1.01} threshold={15} color={outlineColor} />
                    )
                )}
            </mesh>
        </group>
    );
};

const ItemEditor = ({ item, roomId, onClose }: any) => {
    const { addItem, updateItem } = useStore((state) => state);

    const [name, setName] = useState(item?.name || '');
    const [metaphor, setMetaphor] = useState(item?.metaphor || '');

    const [shape, setShape] = useState(item?.shape || 'box');

    // Primary color (HSL sliders)
    const [hsl, setHsl] = useState(hexToHsl(item?.color || ITEM_COLORS[0]));
    const [color, setColor] = useState(item?.color || ITEM_COLORS[0]);

    // Multi-color palette
    const [color2, setColor2] = useState(item?.color2 || '#00ffff');
    const [color3, setColor3] = useState(item?.color3 || '#ffe66d');

    // Modes
    const [colorMode, setColorMode] = useState(item?.colorMode || 'single'); // single | gradient | pattern | face
    const [patternType, setPatternType] = useState(item?.patternType || 'gradient');
    const [patternScale, setPatternScale] = useState(item?.patternScale !== undefined ? item?.patternScale : 6);

    const [materialPreset, setMaterialPreset] = useState(item?.materialPreset || 'glass');
    const [emissiveIntensity, setEmissiveIntensity] = useState(item?.emissiveIntensity !== undefined ? item?.emissiveIntensity : 0.25);

    // Outline (Gemini-style) customization
    const [outlineEnabled, setOutlineEnabled] = useState(item?.outlineEnabled !== undefined ? item?.outlineEnabled : true);
    const [outlineMode, setOutlineMode] = useState(item?.outlineMode || 'edges'); // edges | toon
    const [outlineColor, setOutlineColor] = useState(item?.outlineColor || '#0b0b0b');
    const [outlineThickness, setOutlineThickness] = useState(item?.outlineThickness !== undefined ? item?.outlineThickness : 0.02);

    // Object motion + physical params
    const [scale, setScale] = useState(item?.scale || 1);
    const [roughness, setRoughness] = useState(item?.roughness !== undefined ? item?.roughness : 0.25);
    const [metalness, setMetalness] = useState(item?.metalness !== undefined ? item?.metalness : 0.2);
    const [floatSpeed, setFloatSpeed] = useState(item?.floatSpeed !== undefined ? item?.floatSpeed : 1);

    // Tabs
    const [activeTab, setActiveTab] = useState('basic'); // basic | style | draw
    const [shapeSubTab, setShapeSubTab] = useState('draw'); // draw | preset | upload

    // Custom draw
    const [customPoints, setCustomPoints] = useState(item?.points || []);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);

    // PNG upload "flop into 3D" (as-is)
    const [textureUrl, setTextureUrl] = useState<string | null>(item?.textureUrl || null);
    const [imageAspectRatio, setImageAspectRatio] = useState(item?.imageAspectRatio || 1);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        setColor(hslToHex(hsl.h, hsl.s, hsl.l));
    }, [hsl]);

    const CANVAS_SIZE = 320;
    const SCALE_FACTOR = 80;

    const mapPointToCanvas = (p: any) => ({
        x: p.x * SCALE_FACTOR + CANVAS_SIZE / 2,
        y: -p.y * SCALE_FACTOR + CANVAS_SIZE / 2
    });

    const mapCanvasToPoint = (x: number, y: number) => ({
        x: (x - CANVAS_SIZE / 2) / SCALE_FACTOR,
        y: -(y - CANVAS_SIZE / 2) / SCALE_FACTOR
    });

    const getPointerPos = (e: any) => {
        if (!canvasRef.current) return { x: 0, y: 0 };
        const rect = canvasRef.current.getBoundingClientRect();
        const scaleX = CANVAS_SIZE / rect.width;
        const scaleY = CANVAS_SIZE / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    };

    useEffect(() => {
        if (activeTab !== 'draw' || shapeSubTab !== 'draw' || !canvasRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

        // background
        ctx.fillStyle = '#101028';
        ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

        // grid
        ctx.strokeStyle = '#242448';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let i = 0; i <= CANVAS_SIZE; i += 20) {
            ctx.moveTo(i, 0); ctx.lineTo(i, CANVAS_SIZE);
            ctx.moveTo(0, i); ctx.lineTo(CANVAS_SIZE, i);
        }
        ctx.stroke();

        ctx.strokeStyle = '#34345e';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= CANVAS_SIZE; i += 80) {
            ctx.moveTo(i, 0); ctx.lineTo(i, CANVAS_SIZE);
            ctx.moveTo(0, i); ctx.lineTo(CANVAS_SIZE, i);
        }
        ctx.stroke();

        // shape
        if (customPoints.length > 0) {
            if (customPoints.length > 2) {
                ctx.fillStyle = 'rgba(78, 205, 196, 0.15)';
                ctx.beginPath();
                const p0 = mapPointToCanvas(customPoints[0]);
                ctx.moveTo(p0.x, p0.y);
                for (let i = 1; i < customPoints.length; i++) {
                    const p = mapPointToCanvas(customPoints[i]);
                    ctx.lineTo(p.x, p.y);
                }
                ctx.closePath();
                ctx.fill();
            }

            ctx.strokeStyle = '#4ecdc4';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            const p0 = mapPointToCanvas(customPoints[0]);
            ctx.moveTo(p0.x, p0.y);
            for (let i = 1; i < customPoints.length; i++) {
                const p = mapPointToCanvas(customPoints[i]);
                ctx.lineTo(p.x, p.y);
            }
            if (customPoints.length > 2) ctx.closePath();
            ctx.stroke();

            customPoints.forEach((pt: any, idx: number) => {
                const p = mapPointToCanvas(pt);
                ctx.fillStyle = idx === 0 ? '#ff6b6b' : '#4ecdc4';
                ctx.beginPath();
                ctx.arc(p.x, p.y, idx === 0 ? 6 : 4, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '12px sans-serif';
        ctx.fillText('Free draw anywhere (no center snapping).', 10, 20);
    }, [activeTab, shapeSubTab, customPoints]);

    const startDrawing = (e: any) => {
        const pos = getPointerPos(e);
        setCustomPoints([mapCanvasToPoint(pos.x, pos.y)]);
        setIsDrawing(true);
    };

    const draw = (e: any) => {
        if (!isDrawing) return;
        const pos = getPointerPos(e);
        const newPoint = mapCanvasToPoint(pos.x, pos.y);
        const lastPoint = customPoints[customPoints.length - 1];
        const dist = lastPoint ? Math.hypot(newPoint.x - lastPoint.x, newPoint.y - lastPoint.y) : 1;
        if (dist > 0.03) setCustomPoints((prev: any) => [...prev, newPoint]);
    };

    const stopDrawing = () => {
        setIsDrawing(false);
        if (customPoints.length > 2) setShape('custom');
    };

    const handleUploadPNG = (e: any) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        setUploading(true);
        const reader = new FileReader();
        reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            const img = new Image();
            img.onload = () => {
                setImageAspectRatio(img.width / img.height);
                setTextureUrl(dataUrl);
                setShape('image');
                setUploading(false);
            };
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
    };

    const handleSubmit = (e: any) => {
        e.preventDefault();
        if (!name.trim()) return;

        const itemData = {
            name,
            metaphor,
            shape,
            color,
            color2,
            color3,
            colorMode,
            patternType,
            patternScale,
            materialPreset,
            emissiveIntensity,
            scale,
            roughness,
            metalness,
            floatSpeed,
            points: shape === 'custom' ? customPoints : undefined,
            textureUrl: shape === 'image' ? textureUrl : (item?.textureUrl || null),
            imageAspectRatio: shape === 'image' ? imageAspectRatio : (item?.imageAspectRatio || 1),
            edgeColor: shape === 'image' ? (item?.edgeColor || '#111111') : undefined,
            outlineEnabled,
            outlineMode,
            outlineColor,
            outlineThickness
        };

        if (item) updateItem(roomId, item.id, itemData);
        else addItem(roomId, itemData);

        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 font-sans">
            <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-lg slide-in flex flex-col max-h-[90vh]">
                <div className="p-6 pb-2 border-b border-gray-700">
                    <h2 className="text-2xl font-bold text-white font-comic">{item ? 'Edit Memory' : 'Add New Memory'}</h2>
                    <div className="flex gap-4 mt-4 text-sm font-medium">
                        <button type="button" onClick={() => setActiveTab('basic')} className={`pb-2 border-b-2 transition-colors ${activeTab === 'basic' ? 'border-blue-500 text-white' : 'border-transparent text-gray-400 hover:text-white'}`}>Basic Info</button>
                        <button type="button" onClick={() => setActiveTab('style')} className={`pb-2 border-b-2 transition-colors ${activeTab === 'style' ? 'border-blue-500 text-white' : 'border-transparent text-gray-400 hover:text-white'}`}>Style</button>
                        <button type="button" onClick={() => setActiveTab('draw')} className={`pb-2 border-b-2 transition-colors ${activeTab === 'draw' ? 'border-blue-500 text-white' : 'border-transparent text-gray-400 hover:text-white'}`}>Shape</button>
                    </div>
                </div>

                <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                    <form id="itemForm" onSubmit={handleSubmit} className="space-y-6">
                        {activeTab === 'basic' && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Name</label>
                                    <input value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" placeholder="Enter memory name..." autoFocus />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Description / Metaphor</label>
                                    <textarea value={metaphor} onChange={(e) => setMetaphor(e.target.value)} className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 h-28 resize-none" placeholder="Describe this memory..." />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Shape</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {ITEM_SHAPES.map((s) => (
                                            <button key={s} type="button" onClick={() => setShape(s)} className={`px-3 py-3 rounded-lg text-sm capitalize transition-all border-2 ${shape === s ? 'border-blue-500 bg-blue-500/20 text-white' : 'border-gray-700 bg-gray-800 text-gray-300 hover:bg-gray-750'}`}>
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-2">Tip: upload PNG in the Shape tab to create an <span className="text-gray-300">image card</span> in 3D.</p>
                                </div>
                            </>
                        )}

                        {activeTab === 'style' && (
                            <>
                                <div className="bg-gray-800/40 border border-gray-700 rounded-xl p-3">
                                    <div className="flex items-center justify-between mb-2">
                                        <div>
                                            <div className="text-sm font-bold text-gray-200">Live Preview</div>
                                            <div className="text-xs text-gray-500">Drag to rotate • Scroll to zoom</div>
                                        </div>
                                        <div className="text-xs text-gray-400">{shape}</div>
                                    </div>
                                    <div className="h-44 rounded-lg overflow-hidden border border-gray-700 bg-gradient-to-br from-black/30 to-purple-900/20">
                                        <Canvas
                                            shadows
                                            dpr={[1, 1.5]}
                                            camera={{ position: [0, 1.6, 3.2], fov: 45 }}
                                            gl={{ antialias: true, powerPreference: 'high-performance' }}
                                        >
                                            <color attach="background" args={["#0b0b12"]} />
                                            <ambientLight intensity={0.7} />
                                            <directionalLight position={[3, 4, 2]} intensity={1.1} castShadow />
                                            <directionalLight position={[-3, 2, -2]} intensity={0.5} />
                                            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, 0]} receiveShadow>
                                                <planeGeometry args={[8, 8]} />
                                                <meshStandardMaterial color="#0f0f18" roughness={0.95} />
                                            </mesh>

                                            <PreviewModel
                                                draft={{
                                                    shape,
                                                    points: shape === 'custom' ? customPoints : undefined,
                                                    color,
                                                    color2,
                                                    color3,
                                                    colorMode,
                                                    patternType,
                                                    patternScale,
                                                    materialPreset,
                                                    emissiveIntensity,
                                                    scale,
                                                    roughness,
                                                    metalness,
                                                    textureUrl: shape === 'image' ? textureUrl : null,
                                                    imageAspectRatio,
                                                    edgeColor: '#111111',
                                                    outlineEnabled,
                                                    outlineMode,
                                                    outlineColor,
                                                    outlineThickness
                                                }}
                                            />

                                            <OrbitControls enablePan={false} enableDamping dampingFactor={0.08} />
                                        </Canvas>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-3">Primary Color (HSL)</label>
                                    <div className="flex gap-4 mb-4">
                                        <div className="w-20 h-20 rounded-xl shadow-inner flex-shrink-0" style={{ backgroundColor: color }} />
                                        <div className="flex-1 space-y-3">
                                            <div>
                                                <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Hue</span><span>{Math.round(hsl.h * 360)}°</span></div>
                                                <input type="range" min="0" max="1" step="0.01" value={hsl.h} onChange={(e) => setHsl({ ...hsl, h: parseFloat(e.target.value) })} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" style={{ background: 'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)' }} />
                                            </div>
                                            <div>
                                                <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Saturation</span><span>{Math.round(hsl.s * 100)}%</span></div>
                                                <input type="range" min="0" max="1" step="0.01" value={hsl.s} onChange={(e) => setHsl({ ...hsl, s: parseFloat(e.target.value) })} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                                            </div>
                                            <div>
                                                <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Lightness</span><span>{Math.round(hsl.l * 100)}%</span></div>
                                                <input type="range" min="0" max="1" step="0.01" value={hsl.l} onChange={(e) => setHsl({ ...hsl, l: parseFloat(e.target.value) })} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2 mb-3">
                                        {ITEM_COLORS.slice(0, 10).map((c) => (
                                            <button key={c} type="button" onClick={() => { setColor(c); setHsl(hexToHsl(c)); }} className="w-6 h-6 rounded-full border border-gray-600 hover:scale-110 transition-transform" style={{ backgroundColor: c }} />
                                        ))}
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-gray-800/60 border border-gray-700 rounded-lg p-3">
                                            <label className="block text-xs text-gray-400 mb-2">Secondary</label>
                                            <div className="flex items-center gap-2">
                                                <input type="color" value={color2} onChange={(e) => setColor2(e.target.value)} className="w-10 h-10" />
                                                <span className="text-xs text-gray-400 font-mono">{color2}</span>
                                            </div>
                                        </div>
                                        <div className="bg-gray-800/60 border border-gray-700 rounded-lg p-3">
                                            <label className="block text-xs text-gray-400 mb-2">Accent</label>
                                            <div className="flex items-center gap-2">
                                                <input type="color" value={color3} onChange={(e) => setColor3(e.target.value)} className="w-10 h-10" />
                                                <span className="text-xs text-gray-400 font-mono">{color3}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="border-t border-gray-700 pt-4 space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Multi-Color Mode</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {[
                                                { k: 'single', label: 'Single' },
                                                { k: 'gradient', label: 'Gradient' },
                                                { k: 'pattern', label: 'Pattern' },
                                                { k: 'face', label: 'Face Colors (Box)' }
                                            ].map(({ k, label }) => (
                                                <button key={k} type="button" onClick={() => setColorMode(k)} className={`px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${colorMode === k ? 'bg-blue-600 border-blue-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-750'}`}>
                                                    {label}
                                                </button>
                                            ))}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-2">Gradient/Pattern applies across most shapes. Face mode is only visible on <span className="text-gray-300">box</span>.</p>
                                    </div>

                                    {colorMode !== 'single' && colorMode !== 'face' && (
                                        <div className="bg-gray-800/60 border border-gray-700 rounded-lg p-3">
                                            <label className="block text-xs text-gray-400 mb-2">Pattern Style</label>
                                            <div className="flex flex-wrap gap-2">
                                                {['gradient', 'stripes', 'checker', 'dots', 'noise'].map((p) => (
                                                    <button key={p} type="button" onClick={() => setPatternType(p)} className={`px-3 py-1.5 rounded-lg text-xs capitalize border ${patternType === p ? 'bg-purple-600 border-purple-500 text-white' : 'bg-gray-900 border-gray-700 text-gray-300 hover:bg-gray-800'}`}>
                                                        {p}
                                                    </button>
                                                ))}
                                            </div>
                                            <div className="mt-3">
                                                <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Pattern Scale</span><span>{patternScale}</span></div>
                                                <input type="range" min="2" max="12" step="1" value={patternScale} onChange={(e) => setPatternScale(parseInt(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                                            </div>
                                        </div>
                                    )}

                                    <div className="bg-gray-800/60 border border-gray-700 rounded-lg p-3">
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Material Feel</label>
                                        <div className="grid grid-cols-3 gap-2">
                                            {['standard', 'glass', 'matte', 'metal', 'emissive', 'toon', 'unlit'].map((m) => (
                                                <button key={m} type="button" onClick={() => setMaterialPreset(m)} className={`px-3 py-2 rounded-lg text-xs capitalize border transition-colors ${materialPreset === m ? 'bg-green-600 border-green-500 text-white' : 'bg-gray-900 border-gray-700 text-gray-300 hover:bg-gray-800'}`}>
                                                    {m}
                                                </button>
                                            ))}
                                        </div>
                                        {materialPreset === 'emissive' && (
                                            <div className="mt-3">
                                                <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Glow Intensity</span><span>{emissiveIntensity.toFixed(2)}</span></div>
                                                <input type="range" min="0" max="2" step="0.05" value={emissiveIntensity} onChange={(e) => setEmissiveIntensity(parseFloat(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                                            </div>
                                        )}
                                        <p className="text-xs text-gray-500 mt-2">Unlit shows pure color (great for bold graphic looks). Glass is shiny/translucent. Toon is comic-styled.</p>
                                    </div>

                                    {/* Gemini-style outlines (Edges / Toon Outline) */}
                                    <div className="bg-gray-800/60 border border-gray-700 rounded-lg p-3">
                                        <div className="flex items-center justify-between">
                                            <label className="text-sm font-medium text-gray-300">Ink / Outline</label>
                                            <button type="button" onClick={() => setOutlineEnabled(!outlineEnabled)} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${outlineEnabled ? 'bg-purple-600' : 'bg-gray-600'}`}>
                                                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition transition-transform ${outlineEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                                            </button>
                                        </div>

                                        {outlineEnabled && (
                                            <div className="mt-3 space-y-3">
                                                <div className="grid grid-cols-2 gap-2">
                                                    {[{ k: 'edges', label: 'Edges' }, { k: 'toon', label: 'Toon' }].map(({ k, label }) => (
                                                        <button
                                                            key={k}
                                                            type="button"
                                                            onClick={() => setOutlineMode(k)}
                                                            className={`px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${outlineMode === k ? 'bg-purple-600 border-purple-500 text-white' : 'bg-gray-900 border-gray-700 text-gray-300 hover:bg-gray-800'}`}
                                                        >
                                                            {label}
                                                        </button>
                                                    ))}
                                                </div>

                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Thickness</span><span>{outlineThickness.toFixed(2)}</span></div>
                                                        <input type="range" min="0.005" max="0.08" step="0.005" value={outlineThickness} onChange={(e) => setOutlineThickness(parseFloat(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                                                    </div>
                                                    <div>
                                                        <div className="text-xs text-gray-400 mb-1">Color</div>
                                                        <div className="flex items-center gap-2">
                                                            <input type="color" value={outlineColor} onChange={(e) => setOutlineColor(e.target.value)} className="w-10 h-10" />
                                                            <span className="text-xs text-gray-400 font-mono">{outlineColor}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <p className="text-xs text-gray-500">Edges = crisp wire contour. Toon = thicker comic outline.</p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Size</span><span>{scale}x</span></div>
                                            <input type="range" min="0.5" max="2" step="0.1" value={scale} onChange={(e) => setScale(parseFloat(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                                        </div>
                                        <div>
                                            <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Float Speed</span><span>{floatSpeed}x</span></div>
                                            <input type="range" min="0" max="4" step="0.1" value={floatSpeed} onChange={(e) => setFloatSpeed(parseFloat(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                                        </div>
                                        <div>
                                            <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Roughness</span><span>{Math.round(roughness * 100)}%</span></div>
                                            <input type="range" min="0" max="1" step="0.05" value={roughness} onChange={(e) => setRoughness(parseFloat(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                                        </div>
                                        <div>
                                            <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Metalness</span><span>{Math.round(metalness * 100)}%</span></div>
                                            <input type="range" min="0" max="1" step="0.05" value={metalness} onChange={(e) => setMetalness(parseFloat(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {activeTab === 'draw' && (
                            <div className="space-y-4">
                                <div className="w-full bg-gray-800/50 rounded-lg border border-gray-700 p-1 flex">
                                    <button type="button" onClick={() => setShapeSubTab('draw')} className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors ${shapeSubTab === 'draw' ? 'bg-gray-700 text-white shadow' : 'text-gray-400 hover:text-gray-200'}`}>Draw</button>
                                    <button type="button" onClick={() => setShapeSubTab('preset')} className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors ${shapeSubTab === 'preset' ? 'bg-gray-700 text-white shadow' : 'text-gray-400 hover:text-gray-200'}`}>Presets</button>
                                    <button type="button" onClick={() => setShapeSubTab('upload')} className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors ${shapeSubTab === 'upload' ? 'bg-gray-700 text-white shadow' : 'text-gray-400 hover:text-gray-200'}`}>Upload PNG</button>
                                </div>

                                {shapeSubTab === 'draw' && (
                                    <>
                                        <div className="flex flex-col items-center">
                                            <div className="relative">
                                                <canvas
                                                    ref={canvasRef}
                                                    width={CANVAS_SIZE}
                                                    height={CANVAS_SIZE}
                                                    className="rounded-xl cursor-crosshair border-2 border-purple-500/50 touch-none shadow-lg shadow-purple-500/20"
                                                    onPointerDown={startDrawing}
                                                    onPointerMove={draw}
                                                    onPointerUp={stopDrawing}
                                                    onPointerLeave={stopDrawing}
                                                />
                                                <div className="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">{customPoints.length} pts</div>
                                            </div>
                                            <div className="flex gap-2 mt-4 w-full">
                                                <button type="button" onClick={() => { setCustomPoints([]); setShape('box'); }} className="flex-1 px-4 py-2 bg-red-900/50 hover:bg-red-800 text-red-300 rounded-lg text-sm">Clear</button>
                                                <button
                                                    type="button"
                                                    onClick={() => setShape('custom')}
                                                    disabled={customPoints.length < 3}
                                                    className={`flex-1 px-4 py-2 rounded-lg text-sm transition-all ${customPoints.length >= 3 ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'bg-gray-700 text-gray-500 cursor-not-allowed'}`}
                                                >
                                                    Use Drawing
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {shapeSubTab === 'preset' && (
                                    <div className="w-full">
                                        <p className="text-gray-400 text-sm mb-3">Choose a pre-made drawing:</p>
                                        <div className="grid grid-cols-2 gap-3">
                                            {Object.entries(SHAPE_PRESETS).map(([key, points]: any) => (
                                                <button
                                                    key={key}
                                                    type="button"
                                                    onClick={() => { setCustomPoints(points); setShape('custom'); setShapeSubTab('draw'); }}
                                                    className="p-3 bg-gray-800 border border-gray-700 rounded-lg hover:border-blue-500 hover:bg-gray-750 transition-all flex flex-col items-center gap-2"
                                                >
                                                    <svg width="40" height="40" viewBox="-2 -2 4 4" className="overflow-visible">
                                                        <path d={`M ${points[0].x} ${-points[0].y} ${points.slice(1).map((p:any) => `L ${p.x} ${-p.y}`).join(' ')} Z`} fill="none" stroke="#4ecdc4" strokeWidth="0.2" />
                                                    </svg>
                                                    <span className="capitalize text-gray-300 text-xs">{key}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {shapeSubTab === 'upload' && (
                                    <div className="w-full flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-700 rounded-xl bg-gray-800/30">
                                        {uploading ? (
                                            <div className="text-blue-400 animate-pulse">Loading PNG...</div>
                                        ) : (
                                            <>
                                                <p className="text-gray-200 text-sm font-medium mb-1">Flop PNG into 3D (as-is)</p>
                                                <p className="text-gray-500 text-xs text-center mb-4">We place your PNG into the scene exactly as it looks, as a slightly thick 3D card.</p>
                                                <label className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg cursor-pointer transition-colors text-sm">
                                                    <span>Choose PNG</span>
                                                    <input type="file" accept="image/png" onChange={handleUploadPNG} className="hidden" />
                                                </label>

                                                {textureUrl && (
                                                    <div className="mt-4 w-full">
                                                        <div className="flex items-center justify-between mb-2">
                                                            <span className="text-xs text-gray-400">Preview</span>
                                                            <span className="text-xs text-gray-500">Aspect: {imageAspectRatio.toFixed(2)}</span>
                                                        </div>
                                                        <div className="bg-black/40 border border-gray-700 rounded-lg p-2 flex items-center justify-center">
                                                            <img src={textureUrl} alt="upload" className="max-h-40 object-contain" />
                                                        </div>
                                                        <div className="mt-3 flex gap-2">
                                                            <button type="button" onClick={() => { setTextureUrl(null); setShape('box'); }} className="flex-1 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm">Remove</button>
                                                            <button type="button" onClick={() => setShape('image')} className="flex-1 px-3 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm">Use as Image</button>
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </form>
                </div>

                <div className="p-6 pt-4 border-t border-gray-700 flex gap-3">
                    <button type="button" onClick={onClose} className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors">Cancel</button>
                    <button form="itemForm" type="submit" className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors font-medium">{item ? 'Save Changes' : 'Add Memory'}</button>
                </div>
            </div>
        </div>
    );
};

const ThemeSelector = ({ currentTheme, onSelect, onClose }: any) => (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 font-sans">
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-lg slide-in">
            <h2 className="text-2xl font-bold text-white mb-4 font-comic">Select Room Theme</h2>

            <div className="grid grid-cols-2 gap-3">
                {Object.entries(ROOM_THEMES).map(([key, theme]: any) => (
                    <button
                        key={key}
                        onClick={() => { onSelect(key); onClose(); }}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${currentTheme === key ? 'border-blue-500 bg-blue-500/20' : 'border-gray-700 hover:border-gray-500 bg-gray-800'}`}
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 rounded-full border-2 border-white/20" style={{ background: `linear-gradient(135deg, ${theme.wallColor}, ${theme.gridSectionColor})` }} />
                            <span className="text-white font-medium">{theme.name}</span>
                        </div>
                        <div className="flex gap-1">
                            <div className="w-4 h-4 rounded" style={{ backgroundColor: theme.light1Color }} />
                            <div className="w-4 h-4 rounded" style={{ backgroundColor: theme.light2Color }} />
                            <div className="w-4 h-4 rounded" style={{ backgroundColor: theme.gridCellColor }} />
                        </div>
                    </button>
                ))}
            </div>

            <button onClick={onClose} className="w-full mt-4 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors">Close</button>
        </div>
    </div>
);

const Sidebar = () => {
    const {
        rooms, currentRoomId, sidebarOpen, isArrangeMode,
        setCurrentRoom, setSidebarOpen, addRoom, deleteRoom,
        updateRoomTheme, updateRoomName, deleteItem, setEditingItem, setArrangeMode
    } = useStore((state) => state);

    const currentRoom = rooms.find(r => r.id === currentRoomId);
    const [showThemeSelector, setShowThemeSelector] = useState(false);
    const [showItemEditor, setShowItemEditor] = useState(false);
    const [editingRoomName, setEditingRoomName] = useState(false);
    const [newRoomName, setNewRoomName] = useState('');

    const handleAddRoom = () => {
        const name = `Room ${rooms.length + 1}`;
        addRoom(name);
    };

    if (!sidebarOpen) {
        return (
            <button
                onClick={() => setSidebarOpen(true)}
                className="absolute top-4 left-4 z-20 bg-gray-900/90 hover:bg-gray-800 text-white p-3 rounded-lg border border-gray-700 transition-colors"
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>
        );
    }

    return (
        <>
            <div className="absolute top-0 left-0 h-full w-80 bg-gray-900/95 border-r border-gray-700 z-20 flex flex-col slide-in backdrop-blur-sm font-sans">
                <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                    <h1 className="text-xl font-bold text-white font-comic">Mind Palace</h1>
                    <button onClick={() => setSidebarOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-3 border-b border-gray-700">
                    <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm text-gray-400 font-medium">ROOMS</span>
                        <button onClick={handleAddRoom} className="ml-auto text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Add
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {rooms.map((room) => (
                            <button
                                key={room.id}
                                onClick={() => setCurrentRoom(room.id)}
                                className={`px-3 py-1.5 rounded-lg text-sm transition-all ${currentRoomId === room.id ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}
                            >
                                {room.name}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="p-3 border-b border-gray-700 bg-gray-800/40">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-white flex items-center gap-2">
                            <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                            </svg>
                            Arrange Mode
                        </span>
                        <button
                            onClick={() => setArrangeMode(!isArrangeMode)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isArrangeMode ? 'bg-purple-600' : 'bg-gray-600'}`}
                        >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition transition-transform ${isArrangeMode ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                        {isArrangeMode ? "Drag objects. Scroll on an object to adjust height." : "Click objects to view details."}
                    </p>
                </div>

                {currentRoom && (
                    <div className="p-4 border-b border-gray-700">
                        <div className="flex items-center gap-2 mb-3">
                            {editingRoomName ? (
                                <input
                                    type="text"
                                    value={newRoomName}
                                    onChange={(e) => setNewRoomName(e.target.value)}
                                    onBlur={() => {
                                        if (newRoomName.trim()) updateRoomName(currentRoom.id, newRoomName);
                                        setEditingRoomName(false);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            if (newRoomName.trim()) updateRoomName(currentRoom.id, newRoomName);
                                            setEditingRoomName(false);
                                        }
                                    }}
                                    className="flex-1 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-white text-lg font-bold focus:outline-none focus:border-blue-500"
                                    autoFocus
                                />
                            ) : (
                                <h2
                                    className="text-lg font-bold text-white flex-1 cursor-pointer hover:text-blue-400"
                                    onClick={() => {
                                        setNewRoomName(currentRoom.name);
                                        setEditingRoomName(true);
                                    }}
                                >
                                    {currentRoom.name}
                                </h2>
                            )}
                            {rooms.length > 1 && (
                                <button onClick={() => deleteRoom(currentRoom.id)} className="text-red-400 hover:text-red-300 p-1" title="Delete Room">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                </button>
                            )}
                        </div>

                        <button
                            onClick={() => setShowThemeSelector(true)}
                            className="w-full flex items-center gap-3 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                        >
                            <div className="w-6 h-6 rounded-full border border-white/20" style={{ background: `linear-gradient(135deg, ${ROOM_THEMES[currentRoom.theme]?.wallColor}, ${ROOM_THEMES[currentRoom.theme]?.gridSectionColor})` }} />
                            <span className="text-gray-300 text-sm">Theme: {ROOM_THEMES[currentRoom.theme]?.name}</span>
                            <svg className="w-4 h-4 text-gray-500 ml-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                )}

                <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-sm text-gray-400 font-medium">MEMORIES ({currentRoom?.items.length || 0})</span>
                        <button onClick={() => setShowItemEditor(true)} className="text-green-400 hover:text-green-300 text-sm flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Add
                        </button>
                    </div>

                    <div className="space-y-2">
                        {currentRoom?.items.map((it: any) => (
                            <div key={it.id} className="bg-gray-800 rounded-lg p-3 group hover:bg-gray-750 transition-colors">
                                <div className="flex items-start gap-3">
                                    {it.shape === 'image' && it.textureUrl ? (
                                        <img src={it.textureUrl} className="w-10 h-10 rounded-lg object-cover border border-white/10" alt="thumb" />
                                    ) : (
                                        <div className="w-10 h-10 rounded-lg flex-shrink-0 mt-0.5 border border-white/10" style={{ background: it.colorMode === 'single' ? it.color : `linear-gradient(135deg, ${it.color}, ${it.color2 || '#000'})` }} />
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-white font-medium truncate">{it.name}</h3>
                                            {it.shape === 'image' && <MiniBadge className="bg-blue-600/30 text-blue-200 border border-blue-500/30">PNG</MiniBadge>}
                                            {it.colorMode && it.colorMode !== 'single' && <MiniBadge className="bg-purple-600/20 text-purple-200 border border-purple-500/30">{it.colorMode}</MiniBadge>}
                                        </div>
                                        <p className="text-gray-400 text-sm truncate">{it.metaphor}</p>
                                    </div>
                                </div>
                                <div className="flex gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => setEditingItem(it)} className="flex-1 text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors">Edit</button>
                                    <button onClick={() => deleteItem(currentRoom.id, it.id)} className="flex-1 text-xs px-2 py-1 bg-red-900/50 hover:bg-red-800/50 text-red-300 rounded transition-colors">Delete</button>
                                </div>
                            </div>
                        ))}

                        {currentRoom?.items.length === 0 && (
                            <div className="text-center py-8 text-gray-500">
                                <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                </svg>
                                <p className="text-sm">No memories yet</p>
                                <p className="text-xs mt-1">Click "Add" to create one</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="p-4 border-t border-gray-700 text-center">
                    <p className="text-xs text-gray-500">Click objects in 3D to view details • Arrange mode for dragging</p>
                </div>
            </div>

            {showThemeSelector && currentRoom && (
                <ThemeSelector
                    currentTheme={currentRoom.theme}
                    onSelect={(theme: string) => updateRoomTheme(currentRoom.id, theme)}
                    onClose={() => setShowThemeSelector(false)}
                />
            )}

            {showItemEditor && currentRoom && (
                <ItemEditor item={null} roomId={currentRoom.id} onClose={() => setShowItemEditor(false)} />
            )}
        </>
    );
};

const MindPalace: React.FC<{ theme: Theme }> = ({ theme }) => {
    const { rooms, currentRoomId, activeItem, setActiveItem, editingItem, setEditingItem, isArrangeMode, setCurrentRoom } = useStore((state) => state);
    const currentRoom = rooms.find(r => r.id === currentRoomId);
    const controlsRef = useRef<any>(null);
    const prevThemeRef = useRef<string | undefined>(currentRoom?.theme);

    // Zoom out animation when theme changes
    useEffect(() => {
        if (currentRoom && controlsRef.current && prevThemeRef.current !== currentRoom.theme) {
            prevThemeRef.current = currentRoom.theme;
            setActiveItem(null);

            // Smooth zoom out then back in
            controlsRef.current.setLookAt(0, 18, 25, 0, 0, 0, true);
            setTimeout(() => {
                if (controlsRef.current) {
                    controlsRef.current.setLookAt(0, 10, 15, 0, 0, 0, true);
                }
            }, 800);
        }
    }, [currentRoom?.theme, setActiveItem]);

    const handleItemClick = useCallback((item: any, position: any) => {
        setActiveItem(item);
        if (item && controlsRef.current && position) {
            const targetPos = new THREE.Vector3(...position);
            const cameraPos = targetPos.clone().add(new THREE.Vector3(0, 1, 3.5));
            controlsRef.current.setLookAt(cameraPos.x, cameraPos.y, cameraPos.z, targetPos.x, targetPos.y, targetPos.z, true);
        }
    }, [setActiveItem]);

    // Initial check if currentRoom exists, otherwise maybe init
    if (!currentRoom) return <div>Loading Mind Palace...</div>;

    return (
        <div className="relative w-full h-full rounded-xl overflow-hidden bg-black/80 border border-white/10">
            <div className="absolute inset-0 z-0">
                <Canvas
                    shadows
                    dpr={[1, 1.5]}
                    camera={{ position: [0, 10, 15], fov: 45 }}
                    gl={{ antialias: true, powerPreference: 'high-performance' }}
                >
                    <Scene room={currentRoom} onItemClick={handleItemClick} activeItem={activeItem} controlsRef={controlsRef} />
                </Canvas>
            </div>

            <Sidebar />

            {activeItem && (
                <div
                    className="fixed top-1/4 right-1/4 z-10 pointer-events-none comic-bubble-enter w-80 md:w-96 font-sans"
                >
                    <div
                        className="speech-bubble p-6 pb-8 bubble-float"
                        style={{
                            '--bubble-color': activeItem.color,
                            background: `linear-gradient(135deg, ${activeItem.color} 0%, ${activeItem.color}dd 50%, ${activeItem.color}aa 100%)`
                        } as React.CSSProperties}
                    >
                        {/* Opening Quote */}
                        <div className="absolute top-3 left-4 text-4xl text-white/70 quote-glow font-serif" style={{ lineHeight: 1 }}>
                            ❝
                        </div>

                        {/* Content */}
                        <div className="mt-5 mb-3">
                            <h2 className="text-2xl md:text-3xl font-bold text-white mb-2 drop-shadow-lg font-comic tracking-wide">
                                {activeItem.name}
                            </h2>
                            <p className="text-base md:text-lg text-white/95 leading-relaxed font-comicbody font-medium">
                                {activeItem.metaphor}
                            </p>
                        </div>

                        {/* Closing Quote */}
                        <div className="absolute bottom-4 right-4 text-4xl text-white/70 quote-glow font-serif" style={{ lineHeight: 1 }}>
                            ❞
                        </div>

                        {/* Footer info */}
                        <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs text-white/60 uppercase tracking-wider font-medium">
                                {activeItem.shape === 'custom' ? 'Custom' : activeItem.shape === 'image' ? 'Image' : activeItem.shape}
                                {' • '}
                                {activeItem.materialPreset || 'glass'}
                                {' • '}
                                {currentRoom.name}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {editingItem && currentRoom && (
                <ItemEditor item={editingItem} roomId={currentRoom.id} onClose={() => setEditingItem(null)} />
            )}

            <div className="absolute bottom-4 right-4 z-10 pointer-events-none">
                <div className="bg-black/70 text-white px-3 py-2 rounded-lg backdrop-blur-sm text-xs text-gray-300 flex flex-col gap-1 items-end">
                    {isArrangeMode && <span className="text-purple-300 font-bold uppercase tracking-wider">Arrange Mode Active</span>}
                    <span>Pan: Right-click • Rotate: Left-click • Zoom: Scroll</span>
                </div>
            </div>
        </div>
    );
};

export default MindPalace;