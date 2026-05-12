'use client';

import { useEffect, useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export const EVENT_HORIZON_RADIUS = 1.0;
export const DISK_INNER = 1.4;
export const DISK_OUTER = 6.0;

function makeAccretionTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 4;
    const ctx = canvas.getContext('2d');

    const g = ctx.createLinearGradient(0, 0, 1024, 0);
    g.addColorStop(0.00, 'rgba(255,255,255,0)');
    g.addColorStop(0.05, 'rgba(255,255,255,0.4)');
    g.addColorStop(0.10, 'rgba(255,250,210,0.95)');
    g.addColorStop(0.18, 'rgba(255,210,120,1.0)');
    g.addColorStop(0.35, 'rgba(255,140,40,0.95)');
    g.addColorStop(0.55, 'rgba(230,80,20,0.85)');
    g.addColorStop(0.75, 'rgba(160,30,10,0.55)');
    g.addColorStop(0.92, 'rgba(80,10,5,0.25)');
    g.addColorStop(1.00, 'rgba(20,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 4);

    // Bright streaks to suggest hot doppler-boosted matter
    for (let i = 0; i < 25; i++) {
        const x = Math.random() * 1024;
        const w = 4 + Math.random() * 14;
        ctx.fillStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.1})`;
        ctx.fillRect(x, 0, w, 4);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
}

function AccretionDisk({ inner, outer, color, tilt = 0.25, lastConsumedAt }) {
    const groupRef = useRef();
    const material1Ref = useRef();
    const material2Ref = useRef();
    const boostStartRef = useRef(null);

    const texture = useMemo(() => makeAccretionTexture(), []);

    const geom = useMemo(() => {
        const g = new THREE.RingGeometry(inner, outer, 192, 1);
        const pos = g.attributes.position;
        const uv = g.attributes.uv;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i);
            const r = v.length();
            const a = Math.atan2(v.y, v.x);
            uv.setXY(i, (r - inner) / (outer - inner), (a / (Math.PI * 2) + 0.5) % 1);
        }
        return g;
    }, [inner, outer]);

    useEffect(() => {
        if (lastConsumedAt) boostStartRef.current = performance.now();
    }, [lastConsumedAt]);

    useFrame((_, delta) => {
        // Compute energy-injection boost (0..1) that decays after a consumption.
        let boost = 0;
        if (boostStartRef.current !== null) {
            const elapsed = (performance.now() - boostStartRef.current) / 1000;
            const boostDur = 1.2;
            if (elapsed >= boostDur) {
                boostStartRef.current = null;
            } else {
                const u = elapsed / boostDur;
                boost = (1 - u) * (1 - u); // ease-out
            }
        }

        if (groupRef.current) {
            groupRef.current.rotation.z += delta * (0.6 + boost * 1.5);
        }
        if (material1Ref.current) {
            material1Ref.current.map.offset.x -= delta * (0.4 + boost * 0.8);
            material1Ref.current.opacity = 1.0 + boost * 0.6;
        }
        if (material2Ref.current) {
            material2Ref.current.map.offset.x -= delta * (0.6 + boost * 0.8);
            material2Ref.current.opacity = 0.55 + boost * 0.7;
        }
    });

    return (
        <group ref={groupRef} rotation={[tilt, 0, 0]}>
            {/* Primary glowing disk */}
            <mesh geometry={geom} rotation={[Math.PI / 2, 0, 0]}>
                <meshBasicMaterial
                    ref={material1Ref}
                    map={texture}
                    color={color}
                    side={THREE.DoubleSide}
                    transparent
                    opacity={1.0}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                />
            </mesh>
            {/* Secondary disk for a thicker, more layered look */}
            <mesh
                geometry={geom}
                rotation={[Math.PI / 2 + 0.04, 0, 0]}
                scale={[1.02, 1.02, 1.02]}
            >
                <meshBasicMaterial
                    ref={material2Ref}
                    map={texture}
                    color="#ffe6b8"
                    side={THREE.DoubleSide}
                    transparent
                    opacity={0.55}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                />
            </mesh>
        </group>
    );
}

function PhotonRing() {
    // Thin bright ring at the photon sphere — visual stand-in for relativistic effects.
    const geom = useMemo(
        () => new THREE.RingGeometry(EVENT_HORIZON_RADIUS * 1.05, EVENT_HORIZON_RADIUS * 1.18, 128, 1),
        []
    );
    return (
        <mesh geometry={geom} rotation={[Math.PI / 2, 0, 0]}>
            <meshBasicMaterial
                color="#fff4d8"
                side={THREE.DoubleSide}
                transparent
                opacity={0.9}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
            />
        </mesh>
    );
}

function GravityGlow() {
    const haloMaterial = useMemo(() => {
        return new THREE.ShaderMaterial({
            vertexShader: `
                varying vec3 vNormal;
                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec3 vNormal;
                void main() {
                    float intensity = pow(max(0.0, 0.55 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.0);
                    vec3 color = vec3(0.45, 0.25, 0.85) * intensity;
                    gl_FragColor = vec4(color, intensity * 0.5);
                }
            `,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            transparent: true,
            depthWrite: false,
        });
    }, []);

    return (
        <mesh scale={[8, 8, 8]}>
            <sphereGeometry args={[EVENT_HORIZON_RADIUS, 32, 32]} />
            <primitive object={haloMaterial} attach="material" />
        </mesh>
    );
}

export default function BlackHole({ lastConsumedAt }) {
    return (
        <group>
            {/* Event horizon — perfectly dark sphere */}
            <mesh>
                <sphereGeometry args={[EVENT_HORIZON_RADIUS, 64, 64]} />
                <meshBasicMaterial color="#000000" toneMapped={false} />
            </mesh>

            {/* Photon sphere ring */}
            <PhotonRing />

            {/* Outer gravitational halo (purple/blue) */}
            <GravityGlow />

            {/* Accretion disk (pulses when energy is injected by consumption) */}
            <AccretionDisk
                inner={DISK_INNER}
                outer={DISK_OUTER}
                color="#ffaa55"
                tilt={0.2}
                lastConsumedAt={lastConsumedAt}
            />
        </group>
    );
}
