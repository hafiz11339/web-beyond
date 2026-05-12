'use client';

import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Stars, Trail } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import BlackHole, { EVENT_HORIZON_RADIUS } from './BlackHole';

export const G = 60.0; // Crushing gravity — fast, dramatic free-fall.
const SPAGHETTI_START = 5.5;
const CONSUME_RADIUS = 1.15; // Slightly larger than event horizon for visual capture
const DRAG_STRENGTH = 1.4; // Accretion-disk friction inside the spaghetti zone
export const SPAWN_RADIUS = 14;

function FallingObject({ id, type, color, baseRadius, initialPos, initialVel, onConsumed }) {
    const groupRef = useRef();
    const meshRef = useRef();
    const matRef = useRef();
    const spawnFlashRef = useRef();
    const posRef = useRef(initialPos.clone());
    const velRef = useRef(initialVel.clone());
    const consumedRef = useRef(false);
    const ageRef = useRef(0);
    const tmpAccel = useRef(new THREE.Vector3()).current;
    const tmpQuat = useRef(new THREE.Quaternion()).current;
    const xAxis = useRef(new THREE.Vector3(1, 0, 0)).current;

    useFrame((_, deltaRaw) => {
        if (consumedRef.current) return;
        const delta = Math.min(deltaRaw, 0.05);
        ageRef.current += delta;

        const pos = posRef.current;
        const vel = velRef.current;
        const r = pos.length();

        if (r < CONSUME_RADIUS) {
            consumedRef.current = true;
            if (onConsumed) onConsumed(id, pos.clone());
            if (groupRef.current) groupRef.current.visible = false;
            return;
        }

        // Newtonian gravity toward origin: a = -G/r^2 * r̂
        const aMag = G / (r * r);
        tmpAccel.copy(pos).normalize().multiplyScalar(-aMag);
        vel.addScaledVector(tmpAccel, delta);

        // Accretion-disk drag: once inside the spaghetti zone, friction strips
        // angular momentum and the object can no longer escape.
        if (r < SPAGHETTI_START) {
            const depth = 1 - r / SPAGHETTI_START;
            const drag = 1 - DRAG_STRENGTH * depth * delta;
            vel.multiplyScalar(Math.max(0.5, drag));
        }

        pos.addScaledVector(vel, delta);

        if (groupRef.current) {
            groupRef.current.position.copy(pos);
        }

        if (meshRef.current) {
            if (r < SPAGHETTI_START) {
                const t = 1 - r / SPAGHETTI_START;
                const stretch = 1 + t * 6;
                const compress = 1 / Math.sqrt(stretch);
                meshRef.current.scale.set(stretch, compress, compress);
                const radial = pos.clone().normalize();
                tmpQuat.setFromUnitVectors(xAxis, radial);
                meshRef.current.quaternion.copy(tmpQuat);
            } else {
                meshRef.current.scale.set(1, 1, 1);
                meshRef.current.quaternion.identity();
            }
        }

        // Heat-up effect: emissive ramps up as object approaches the BH.
        if (matRef.current) {
            const heat =
                r < SPAGHETTI_START
                    ? Math.min(2.5, ((SPAGHETTI_START - r) / SPAGHETTI_START) * 3)
                    : 0;
            const baseEmissive =
                type === 'star' ? 1.4 : type === 'planet' ? 0.05 : 0.0;
            matRef.current.emissiveIntensity = baseEmissive + heat;
        }

        // Spawn flash: brief bright halo for the first ~0.5s of life.
        if (spawnFlashRef.current) {
            const flashDur = 0.5;
            if (ageRef.current < flashDur) {
                const u = ageRef.current / flashDur;
                spawnFlashRef.current.visible = true;
                const s = baseRadius * (3 + u * 5);
                spawnFlashRef.current.scale.setScalar(s);
                spawnFlashRef.current.material.opacity = (1 - u) * 0.9;
            } else if (spawnFlashRef.current.visible) {
                spawnFlashRef.current.visible = false;
            }
        }
    });

    return (
        <>
            <Trail
                target={groupRef}
                width={baseRadius * 2.4}
                color={color}
                length={5}
                decay={1.2}
                attenuation={(t) => t * t}
            />
            <group ref={groupRef} position={initialPos}>
                <mesh ref={meshRef}>
                    <sphereGeometry args={[baseRadius, 24, 24]} />
                    <meshStandardMaterial
                        ref={matRef}
                        color={color}
                        emissive={color}
                        emissiveIntensity={type === 'star' ? 1.4 : 0.05}
                        roughness={0.6}
                        metalness={0}
                        toneMapped={false}
                    />
                </mesh>
                {/* Spawn flash halo */}
                <mesh ref={spawnFlashRef}>
                    <sphereGeometry args={[1, 16, 16]} />
                    <meshBasicMaterial
                        color={color}
                        transparent
                        opacity={0.9}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                        toneMapped={false}
                    />
                </mesh>
            </group>
        </>
    );
}

function ConsumptionFlash({ position, onDone }) {
    const sphereRef = useRef();
    const ringRef = useRef();
    const shockRef = useRef();
    const startRef = useRef(null);

    useFrame(({ clock }) => {
        if (startRef.current === null) startRef.current = clock.getElapsedTime();
        const t = clock.getElapsedTime() - startRef.current;
        const duration = 1.0;
        if (t > duration) {
            onDone();
            return;
        }
        const u = t / duration;
        const ease = 1 - (1 - u) * (1 - u);
        const opacity = (1 - u) * 0.95;

        if (sphereRef.current) {
            const s = 0.6 + ease * 4;
            sphereRef.current.scale.setScalar(s);
            sphereRef.current.material.opacity = opacity;
        }
        if (ringRef.current) {
            const s = 1 + ease * 6;
            ringRef.current.scale.setScalar(s);
            ringRef.current.material.opacity = opacity * 0.85;
        }
        if (shockRef.current) {
            const s = 1 + ease * 11;
            shockRef.current.scale.setScalar(s);
            shockRef.current.material.opacity = (1 - u) * 0.5;
        }
    });

    return (
        <group position={position}>
            {/* Bright inner sphere */}
            <mesh ref={sphereRef}>
                <sphereGeometry args={[0.6, 24, 24]} />
                <meshBasicMaterial
                    color="#fff2c8"
                    transparent
                    opacity={0.95}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                />
            </mesh>
            {/* Inner ring */}
            <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.7, 0.95, 64]} />
                <meshBasicMaterial
                    color="#ffd47e"
                    transparent
                    opacity={0.85}
                    side={THREE.DoubleSide}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                />
            </mesh>
            {/* Outer shockwave ring */}
            <mesh ref={shockRef} rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.0, 1.18, 64]} />
                <meshBasicMaterial
                    color="#ff8830"
                    transparent
                    opacity={0.5}
                    side={THREE.DoubleSide}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                />
            </mesh>
        </group>
    );
}

function SceneContent({ objects, flashes, onConsumed, lastConsumedAt }) {
    return (
        <>
            <PerspectiveCamera makeDefault position={[0, 8, 26]} fov={62} />
            <OrbitControls
                enablePan={false}
                enableZoom
                minDistance={3}
                maxDistance={80}
                autoRotate
                autoRotateSpeed={0.18}
                dampingFactor={0.07}
                enableDamping
            />

            <ambientLight intensity={0.1} color="#5a4a8a" />
            <pointLight
                position={[0, 0, 0]}
                intensity={2.5}
                distance={40}
                decay={1.5}
                color="#ffaa55"
            />

            <Stars
                radius={300}
                depth={120}
                count={10000}
                factor={5}
                saturation={0.3}
                fade
                speed={0.4}
            />

            <BlackHole lastConsumedAt={lastConsumedAt} />

            {objects.map((o) => (
                <FallingObject
                    key={o.id}
                    id={o.id}
                    type={o.type}
                    color={o.color}
                    baseRadius={o.baseRadius}
                    initialPos={o.initialPos}
                    initialVel={o.initialVel}
                    onConsumed={onConsumed}
                />
            ))}

            {flashes.map((f) => (
                <ConsumptionFlash key={f.id} position={f.position} onDone={f.onDone} />
            ))}

            {/* Post-processing — heavier bloom for the BH scene; the
                accretion disk and consumption flashes are the stars here. */}
            <EffectComposer multisampling={0}>
                <Bloom
                    intensity={0.95}
                    luminanceThreshold={0.18}
                    luminanceSmoothing={0.92}
                    mipmapBlur
                />
            </EffectComposer>
        </>
    );
}

let __nextId = 1;
export const nextId = () => __nextId++;

const PRESETS = {
    planet: () => {
        const palette = ['#3a78c2', '#c1492b', '#7eb3bd', '#d6c79a', '#9bcad0', '#2a4d8c'];
        return {
            type: 'planet',
            color: palette[Math.floor(Math.random() * palette.length)],
            baseRadius: 0.5 + Math.random() * 0.3,
        };
    },
    star: () => ({
        type: 'star',
        color: ['#fff4c8', '#ffd0a0', '#a8d4ff'][Math.floor(Math.random() * 3)],
        baseRadius: 0.6 + Math.random() * 0.25,
    }),
    asteroid: () => ({
        type: 'asteroid',
        color: '#8e7e6a',
        baseRadius: 0.22 + Math.random() * 0.15,
    }),
};

export function spawnObject(kind) {
    const preset = PRESETS[kind]();
    const theta = Math.random() * Math.PI * 2;
    // Narrower latitude band — keeps spawns close to the orbital plane that
    // the camera is roughly looking at.
    const phi = (Math.random() - 0.5) * 0.35;
    const pos = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi) * SPAWN_RADIUS,
        Math.sin(phi) * SPAWN_RADIUS,
        Math.sin(theta) * Math.cos(phi) * SPAWN_RADIUS
    );

    // Tangential component — well below circular orbit so it can't escape
    // (10–30% of v_orbital → periapsis is well inside the event horizon).
    const tangent = new THREE.Vector3(-Math.sin(theta), 0, Math.cos(theta));
    const vOrbit = Math.sqrt(G / SPAWN_RADIUS);
    const vTang = vOrbit * (0.1 + Math.random() * 0.2);

    // Inward radial bias — extra push toward the singularity so even
    // slightly over-energetic spawns can't recover an orbit.
    const inward = pos.clone().normalize().multiplyScalar(-vOrbit * (0.08 + Math.random() * 0.1));

    const vel = tangent.multiplyScalar(vTang).add(inward);
    return {
        id: nextId(),
        ...preset,
        initialPos: pos,
        initialVel: vel,
    };
}

export default function BlackHoleScene({ objects, flashes, onConsumed, lastConsumedAt }) {
    return (
        <div style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}>
            <Canvas
                gl={{
                    antialias: true,
                    alpha: false,
                    powerPreference: 'high-performance',
                }}
                style={{ background: '#02020a' }}
            >
                <Suspense fallback={null}>
                    <SceneContent
                        objects={objects}
                        flashes={flashes}
                        onConsumed={onConsumed}
                        lastConsumedAt={lastConsumedAt}
                    />
                </Suspense>
            </Canvas>
        </div>
    );
}
