'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { Line, Html } from '@react-three/drei';

export default function OrbitPath({ l2Position = [6, 0.2, 0] }) {
    // Generate halo orbit ellipse points
    const orbitPoints = useMemo(() => {
        const points = [];
        const segments = 128;
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            const x = l2Position[0] + Math.cos(angle) * 0.3;
            const y = l2Position[1] + Math.sin(angle) * 0.15;
            const z = l2Position[2] + Math.sin(angle * 0.5) * 0.1;
            points.push([x, y, z]);
        }
        return points;
    }, [l2Position]);

    // Earth-to-L2 line points
    const connectionLine = useMemo(() => {
        return [
            [1.2, 0, 0],  // Just outside Earth
            [l2Position[0] - 0.5, l2Position[1], l2Position[2]],  // Near L2
        ];
    }, [l2Position]);

    // Distance markers along the line
    const midPoint = useMemo(() => {
        return [
            (1.2 + l2Position[0] - 0.5) / 2,
            l2Position[1] / 2 + 0.3,
            l2Position[2] / 2,
        ];
    }, [l2Position]);

    return (
        <group>
            {/* Halo orbit path */}
            <Line
                points={orbitPoints}
                color="#00E5FF"
                lineWidth={1}
                transparent
                opacity={0.4}
                dashed
                dashScale={8}
                dashSize={0.1}
                gapSize={0.05}
            />

            {/* Earth to L2 connection line */}
            <Line
                points={connectionLine}
                color="#00E5FF"
                lineWidth={0.5}
                transparent
                opacity={0.2}
                dashed
                dashScale={4}
                dashSize={0.2}
                gapSize={0.1}
            />

            {/* L2 point marker */}
            <mesh position={l2Position}>
                <sphereGeometry args={[0.04, 16, 16]} />
                <meshBasicMaterial
                    color="#00E5FF"
                    transparent
                    opacity={0.6}
                />
            </mesh>

            {/* L2 label */}
            <Html position={[l2Position[0], l2Position[1] - 0.5, l2Position[2]]} center>
                <div style={{
                    color: '#00E5FF',
                    fontSize: '10px',
                    fontFamily: 'Inter, sans-serif',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '2px',
                    whiteSpace: 'nowrap',
                    textShadow: '0 0 10px rgba(0, 229, 255, 0.5)',
                    userSelect: 'none',
                }}>
                    L2 Lagrange Point
                </div>
            </Html>

            {/* Distance label */}
            <Html position={midPoint} center>
                <div style={{
                    color: 'rgba(0, 229, 255, 0.6)',
                    fontSize: '9px',
                    fontFamily: 'Inter, sans-serif',
                    fontWeight: 400,
                    whiteSpace: 'nowrap',
                    userSelect: 'none',
                }}>
                    ~1.5 Million km
                </div>
            </Html>
        </group>
    );
}
