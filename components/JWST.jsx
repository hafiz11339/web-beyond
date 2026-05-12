'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function HexagonalMirror({ position = [0, 0, 0], scale = 1 }) {
    const shape = useMemo(() => {
        const s = new THREE.Shape();
        const size = 0.12 * scale;
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 6;
            const x = Math.cos(angle) * size;
            const y = Math.sin(angle) * size;
            if (i === 0) s.moveTo(x, y);
            else s.lineTo(x, y);
        }
        s.closePath();
        return s;
    }, [scale]);

    return (
        <mesh position={position} rotation={[0, 0, 0]}>
            <shapeGeometry args={[shape]} />
            <meshStandardMaterial
                color="#FFD700"
                metalness={0.9}
                roughness={0.1}
                emissive="#B8860B"
                emissiveIntensity={0.2}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
}

function MirrorArray() {
    const mirrors = useMemo(() => {
        const positions = [];
        const size = 0.12;
        const h = size * Math.sqrt(3);
        // Hexagonal grid - 18 segments in 3 rings
        // Ring 0 (center): 1 hex — but JWST has no center mirror, skip
        // Ring 1: 6 hexes
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i;
            positions.push([Math.cos(angle) * h, Math.sin(angle) * h, 0]);
        }
        // Ring 2: 12 hexes
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i;
            positions.push([Math.cos(angle) * h * 2, Math.sin(angle) * h * 2, 0]);
            const midAngle = (Math.PI / 3) * (i + 0.5);
            positions.push([Math.cos(midAngle) * h * 1.73, Math.sin(midAngle) * h * 1.73, 0]);
        }
        return positions;
    }, []);

    return (
        <group>
            {mirrors.map((pos, i) => (
                <HexagonalMirror key={i} position={pos} />
            ))}
        </group>
    );
}

function Sunshield() {
    const shape = useMemo(() => {
        const s = new THREE.Shape();
        // Diamond/kite shape for sunshield
        s.moveTo(0, 0.5);
        s.lineTo(0.35, 0);
        s.lineTo(0, -0.6);
        s.lineTo(-0.35, 0);
        s.closePath();
        return s;
    }, []);

    return (
        <group position={[0, 0, -0.15]}>
            {[0, 1, 2, 3, 4].map((layer) => (
                <mesh
                    key={layer}
                    position={[0, 0, -layer * 0.02]}
                    scale={[1 + layer * 0.05, 1 + layer * 0.05, 1]}
                >
                    <shapeGeometry args={[shape]} />
                    <meshStandardMaterial
                        color={layer === 0 ? '#C0C0C0' : '#8A7D72'}
                        metalness={0.6}
                        roughness={0.4}
                        transparent
                        opacity={0.7 - layer * 0.08}
                        side={THREE.DoubleSide}
                    />
                </mesh>
            ))}
        </group>
    );
}

export default function JWST({ basePosition = [6, 0.2, 0], onClick }) {
    const groupRef = useRef();
    const glowRef = useRef();
    const hoveredRef = useRef(false);
    const glowMixRef = useRef(0);

    useFrame(({ clock }, delta) => {
        if (groupRef.current) {
            const t = clock.getElapsedTime();
            // Subtle halo orbit wobble
            groupRef.current.position.x = basePosition[0] + Math.cos(t * 0.15) * 0.3;
            groupRef.current.position.y = basePosition[1] + Math.sin(t * 0.15) * 0.15;
            groupRef.current.position.z = basePosition[2] + Math.sin(t * 0.08) * 0.1;
            // Gentle rotation
            groupRef.current.rotation.y = Math.sin(t * 0.1) * 0.1;
        }
        if (glowRef.current) {
            const t = clock.getElapsedTime();
            const target = hoveredRef.current ? 1 : 0;
            glowMixRef.current += (target - glowMixRef.current) * Math.min(1, delta * 6);
            const base = 0.15 + Math.sin(t * 2) * 0.05;
            const boost = glowMixRef.current * 0.25;
            glowRef.current.material.opacity = base + boost;
            const s = 2 + glowMixRef.current * 0.3;
            glowRef.current.scale.set(s, s, s);
        }
    });

    const handlePointerOver = (e) => {
        e.stopPropagation();
        hoveredRef.current = true;
        if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
    };

    const handlePointerOut = (e) => {
        e.stopPropagation();
        hoveredRef.current = false;
        if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
    };

    const handleClick = (e) => {
        e.stopPropagation();
        if (onClick) onClick();
    };

    return (
        <group
            ref={groupRef}
            position={basePosition}
            scale={[0.8, 0.8, 0.8]}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
        >
            {/* Primary mirror array */}
            <group rotation={[0.1, 0, 0]}>
                <MirrorArray />
            </group>

            {/* Secondary mirror support struts */}
            {[0, 1, 2].map((i) => {
                const angle = (Math.PI * 2 / 3) * i + Math.PI / 6;
                return (
                    <mesh
                        key={i}
                        position={[
                            Math.cos(angle) * 0.15,
                            Math.sin(angle) * 0.15,
                            0.15
                        ]}
                        rotation={[Math.PI / 2 - 0.3, 0, angle]}
                    >
                        <cylinderGeometry args={[0.003, 0.003, 0.35, 4]} />
                        <meshStandardMaterial color="#555" metalness={0.8} roughness={0.3} />
                    </mesh>
                );
            })}

            {/* Secondary mirror */}
            <mesh position={[0, 0, 0.3]}>
                <cylinderGeometry args={[0.035, 0.035, 0.01, 6]} />
                <meshStandardMaterial
                    color="#FFD700"
                    metalness={0.95}
                    roughness={0.05}
                    emissive="#B8860B"
                    emissiveIntensity={0.15}
                />
            </mesh>

            {/* Sunshield */}
            <Sunshield />

            {/* Spacecraft bus */}
            <mesh position={[0, -0.35, -0.2]}>
                <boxGeometry args={[0.15, 0.1, 0.12]} />
                <meshStandardMaterial color="#444" metalness={0.7} roughness={0.4} />
            </mesh>

            {/* Solar panel */}
            <mesh position={[0.2, -0.35, -0.2]} rotation={[0, 0, 0.2]}>
                <boxGeometry args={[0.2, 0.005, 0.08]} />
                <meshStandardMaterial color="#1a1a6e" metalness={0.5} roughness={0.3} />
            </mesh>

            {/* Label glow */}
            <mesh ref={glowRef} position={[0, 0, 0]} scale={[2, 2, 2]}>
                <sphereGeometry args={[0.3, 16, 16]} />
                <meshBasicMaterial
                    color="#FFD700"
                    transparent
                    opacity={0.15}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                />
            </mesh>
        </group>
    );
}
