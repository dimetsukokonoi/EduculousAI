import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SectionId } from '../types.ts';
import { ROOM_CONFIGS, COLORS } from '../constants.ts';

interface RoomCanvasProps {
  activeSection: SectionId;
}

const RoomCanvas: React.FC<RoomCanvasProps> = ({ activeSection }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const targetCameraPos = useRef({ x: 0, y: 2, z: 8 });
  const targetLookAt = useRef({ x: 0, y: 1, z: 0 });
  const frameIdRef = useRef<number>(0);

  // Initialize Three.js
  useEffect(() => {
    if (!canvasRef.current) return;

    // SCENE
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0505, 0.05);
    sceneRef.current = scene;

    // CAMERA
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 2, 8);
    cameraRef.current = camera;

    // RENDERER
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    // HELPERS
    const createChair = () => {
        const chairGroup = new THREE.Group();
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x3d2817 });

        const seatGeom = new THREE.BoxGeometry(0.5, 0.08, 0.5);
        const seat = new THREE.Mesh(seatGeom, woodMat);
        seat.position.y = 0.45;
        chairGroup.add(seat);

        const backGeom = new THREE.BoxGeometry(0.5, 0.6, 0.08);
        const back = new THREE.Mesh(backGeom, woodMat);
        back.position.set(0, 0.75, -0.21);
        chairGroup.add(back);

        const legGeom = new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8);
        const legPositions = [
            [-0.2, 0.225, -0.2], [0.2, 0.225, -0.2],
            [-0.2, 0.225, 0.2], [0.2, 0.225, 0.2]
        ];
        legPositions.forEach(pos => {
            const leg = new THREE.Mesh(legGeom, woodMat);
            leg.position.set(pos[0], pos[1], pos[2]);
            chairGroup.add(leg);
        });
        return chairGroup;
    };

    const createCoffeeCup = () => {
        const cupGroup = new THREE.Group();
        const cupGeom = new THREE.CylinderGeometry(0.3, 0.25, 0.5, 16);
        const cupMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const cup = new THREE.Mesh(cupGeom, cupMat);
        cup.position.y = 0.25;
        cupGroup.add(cup);

        const coffeeGeom = new THREE.CylinderGeometry(0.28, 0.28, 0.1, 16);
        const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x3d2817 });
        const coffee = new THREE.Mesh(coffeeGeom, coffeeMat);
        coffee.position.y = 0.45;
        cupGroup.add(coffee);

        const handleGeom = new THREE.TorusGeometry(0.15, 0.03, 8, 16, Math.PI);
        const handle = new THREE.Mesh(handleGeom, cupMat);
        handle.rotation.y = Math.PI / 2;
        handle.rotation.z = Math.PI / 2;
        handle.position.set(0.35, 0.25, 0);
        cupGroup.add(handle);
        return cupGroup;
    };

    // --- ROOM CREATION LOGIC (Simplified from original script) ---
    
    // Base Room
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 30),
        new THREE.MeshStandardMaterial({ color: COLORS.espresso, roughness: 0.9, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const ceiling = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 30),
        new THREE.MeshStandardMaterial({ color: 0x0f0a08, roughness: 1 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 5;
    scene.add(ceiling);

    const wallMat = new THREE.MeshStandardMaterial({ color: COLORS.darkRoast, roughness: 0.8 });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), wallMat);
    backWall.position.set(0, 2.5, -10);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-10, 2.5, 0);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(10, 2.5, 0);
    scene.add(rightWall);

    scene.add(new THREE.AmbientLight(COLORS.espresso, 0.3));

    // Entrance
    const entranceGroup = new THREE.Group();
    const mat = new THREE.Mesh(
        new THREE.BoxGeometry(2, 0.05, 1),
        new THREE.MeshStandardMaterial({ color: COLORS.coffee })
    );
    mat.position.set(0, 0.025, 3);
    entranceGroup.add(mat);

    const archShape = new THREE.Shape();
    archShape.moveTo(-1.5, 0);
    archShape.lineTo(-1.5, 3.5);
    archShape.quadraticCurveTo(-1.5, 4.5, 0, 4.5);
    archShape.quadraticCurveTo(1.5, 4.5, 1.5, 3.5);
    archShape.lineTo(1.5, 0);
    const arch = new THREE.Mesh(
        new THREE.ExtrudeGeometry(archShape, { depth: 0.3, bevelEnabled: false }),
        new THREE.MeshStandardMaterial({ color: 0x3d2817 })
    );
    arch.position.set(0, 0, 4);
    entranceGroup.add(arch);

    const pendant = new THREE.Mesh(
        new THREE.ConeGeometry(0.4, 0.5, 8, 1, true),
        new THREE.MeshStandardMaterial({ color: COLORS.caramel, side: THREE.DoubleSide, metalness: 0.6 })
    );
    pendant.position.set(0, 3.5, 1);
    entranceGroup.add(pendant);

    const entranceLight = new THREE.PointLight(0xffaa55, 2, 15);
    entranceLight.position.set(0, 3.2, 1);
    entranceLight.castShadow = true;
    entranceGroup.add(entranceLight);

    const sideTable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.35, 0.8, 16),
        new THREE.MeshStandardMaterial({ color: 0x3d2817 })
    );
    sideTable.position.set(2.5, 0.4, 1);
    entranceGroup.add(sideTable);
    
    const entranceCup = createCoffeeCup();
    entranceCup.position.set(2.5, 0.85, 1);
    entranceCup.scale.set(0.3, 0.3, 0.3);
    entranceGroup.add(entranceCup);
    scene.add(entranceGroup);

    // Counter
    const counterGroup = new THREE.Group();
    const counterBase = new THREE.Mesh(
        new THREE.BoxGeometry(6, 1.2, 1),
        new THREE.MeshStandardMaterial({ color: COLORS.coffee, roughness: 0.6 })
    );
    counterBase.position.set(3, 0.6, -2);
    counterBase.castShadow = true;
    counterGroup.add(counterBase);

    const counterTop = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, 0.1, 1.2),
        new THREE.MeshStandardMaterial({ color: COLORS.latte, roughness: 0.3, metalness: 0.1 })
    );
    counterTop.position.set(3, 1.25, -2);
    counterGroup.add(counterTop);

    const machine = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 1, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.8, roughness: 0.2 })
    );
    machine.position.set(5, 1.8, -2);
    counterGroup.add(machine);

    for (let i = 0; i < 3; i++) {
        const light = new THREE.PointLight(0xffcc77, 1.5, 8);
        light.position.set(1 + i * 2, 3.5, -1);
        counterGroup.add(light);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({color: 0xffffcc}));
        bulb.position.copy(light.position);
        counterGroup.add(bulb);
    }
    scene.add(counterGroup);

    // Private Table
    const tableGroup = new THREE.Group();
    const tableTop = new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.2, 0.08, 32),
        new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.4 })
    );
    tableTop.position.set(0, 0.8, 0);
    tableTop.castShadow = true;
    tableGroup.add(tableTop);
    
    const tableLeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.15, 0.8, 8),
        new THREE.MeshStandardMaterial({ color: 0x2a1a10 })
    );
    tableLeg.position.set(0, 0.4, 0);
    tableGroup.add(tableLeg);

    for(let i=0; i<4; i++) {
        const angle = (i/4) * Math.PI * 2;
        const chair = createChair();
        chair.position.set(Math.cos(angle)*2, 0, Math.sin(angle)*2);
        chair.rotation.y = -angle + Math.PI;
        tableGroup.add(chair);
    }
    const tableLight = new THREE.PointLight(0xffaa88, 2, 10);
    tableLight.position.set(0, 2.5, 0);
    tableLight.castShadow = true;
    tableGroup.add(tableLight);
    scene.add(tableGroup);

    // Lounge (About)
    const loungeGroup = new THREE.Group();
    const sofa = new THREE.Mesh(
        new THREE.BoxGeometry(3, 0.4, 1),
        new THREE.MeshStandardMaterial({color: COLORS.coffee})
    );
    sofa.position.set(-3, 0.2, 0);
    loungeGroup.add(sofa);
    const sofaBack = new THREE.Mesh(
        new THREE.BoxGeometry(3, 0.8, 0.3),
        new THREE.MeshStandardMaterial({color: COLORS.coffee})
    );
    sofaBack.position.set(-3, 0.6, -0.4);
    loungeGroup.add(sofaBack);
    
    const loungeLight = new THREE.PointLight(0xff9966, 2, 12);
    loungeLight.position.set(-5, 2, 1);
    loungeGroup.add(loungeLight);
    scene.add(loungeGroup);

    // Library (Resources)
    const libraryGroup = new THREE.Group();
    const shelfBack = new THREE.Mesh(
        new THREE.BoxGeometry(4, 4, 0.1),
        new THREE.MeshStandardMaterial({color: 0x3d2817})
    );
    shelfBack.position.set(0, 2, -4);
    libraryGroup.add(shelfBack);
    
    for(let i=0; i<5; i++){
        const shelf = new THREE.Mesh(
            new THREE.BoxGeometry(4, 0.1, 0.5),
            new THREE.MeshStandardMaterial({color: 0x3d2817})
        );
        shelf.position.set(0, 0.5 + i*0.9, -3.75);
        libraryGroup.add(shelf);
    }
    const deskLight = new THREE.PointLight(0xffffcc, 1.5, 6);
    deskLight.position.set(0.5, 1.5, 0);
    libraryGroup.add(deskLight);
    scene.add(libraryGroup);

    // Booth (Contact)
    const boothGroup = new THREE.Group();
    const boothSeat = new THREE.Mesh(
        new THREE.BoxGeometry(2, 0.5, 0.8),
        new THREE.MeshStandardMaterial({color: 0x8b4513})
    );
    boothSeat.position.set(-2, 0.25, 0);
    boothGroup.add(boothSeat);
    const boothLight = new THREE.PointLight(0xffbb66, 2, 8);
    boothLight.position.set(-1.5, 2.5, -0.5);
    boothGroup.add(boothLight);
    scene.add(boothGroup);

    // Particles
    const particleCount = 200;
    const pGeom = new THREE.BufferGeometry();
    const pPos = new Float32Array(particleCount * 3);
    for(let i=0; i<particleCount*3; i+=3) {
        pPos[i] = (Math.random()-0.5)*20;
        pPos[i+1] = Math.random()*5;
        pPos[i+2] = (Math.random()-0.5)*20;
    }
    pGeom.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const particles = new THREE.Points(
        pGeom, 
        new THREE.PointsMaterial({color: COLORS.caramel, size: 0.03, transparent: true, opacity: 0.4})
    );
    particles.name = 'particles';
    scene.add(particles);

    // Resize Handler
    const handleResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    const clock = new THREE.Clock();
    const animate = () => {
        const delta = clock.getDelta();
        const time = clock.getElapsedTime();

        // Smooth camera
        camera.position.x += (targetCameraPos.current.x - camera.position.x) * 0.03;
        camera.position.y += (targetCameraPos.current.y - camera.position.y) * 0.03;
        camera.position.z += (targetCameraPos.current.z - camera.position.z) * 0.03;

        camera.lookAt(targetLookAt.current.x, targetLookAt.current.y, targetLookAt.current.z);

        // Particles
        const positions = particles.geometry.attributes.position.array as Float32Array;
        for(let i=0; i<positions.length; i+=3) {
            positions[i+1] += 0.003;
            if(positions[i+1] > 5) positions[i+1] = 0;
        }
        particles.geometry.attributes.position.needsUpdate = true;
        particles.rotation.y = time * 0.02;

        renderer.render(scene, camera);
        frameIdRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
        window.removeEventListener('resize', handleResize);
        cancelAnimationFrame(frameIdRef.current);
        if (rendererRef.current && canvasRef.current) {
            rendererRef.current.dispose();
        }
    };
  }, []);

  // Handle section changes
  useEffect(() => {
    const config = ROOM_CONFIGS[activeSection];
    if (config && sceneRef.current) {
        targetCameraPos.current = { ...config.camera };
        targetLookAt.current = { ...config.lookAt };
        // Update fog color
        if (sceneRef.current.fog) {
            // @ts-ignore
            sceneRef.current.fog.color.setHex(config.ambientColor);
        }
    }
  }, [activeSection]);

  return <canvas ref={canvasRef} className="fixed top-0 left-0 w-full h-full z-0" />;
};

export default RoomCanvas;