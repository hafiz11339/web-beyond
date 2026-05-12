'use client';

import { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, Html } from '@react-three/drei';
import * as THREE from 'three';

// 1 AU = 50 scene units. Sun sits at sunPosition; everything else orbits.
// Exported so the camera controller can compute planet positions deterministically.
export const PLANETS = [
    {
        name: 'Mercury',
        radius: 0.32,
        distance: 14,
        orbitSpeed: 0.22,
        spinSpeed: 0.04,
        axialTilt: 0.03,
        startAngle: Math.PI / 3,
        baseColor: '#8a7e74',
        secondary: '#3d342d',
        type: 'rocky',
    },
    {
        name: 'Venus',
        radius: 0.78,
        distance: 28,
        orbitSpeed: 0.16,
        spinSpeed: -0.01,
        axialTilt: 0.05,
        startAngle: -Math.PI / 4,
        baseColor: '#e8c98a',
        secondary: '#a8884a',
        type: 'rocky',
    },
    {
        name: 'Mars',
        radius: 0.55,
        distance: 75,
        orbitSpeed: 0.085,
        spinSpeed: 0.05,
        axialTilt: 0.44,
        startAngle: Math.PI * 0.8,
        baseColor: '#c1492b',
        secondary: '#5a1f10',
        type: 'rocky',
    },
    {
        name: 'Jupiter',
        radius: 3.4,
        distance: 115,
        orbitSpeed: 0.038,
        spinSpeed: 0.12,
        axialTilt: 0.05,
        startAngle: -Math.PI / 2,
        type: 'jupiter',
        moons: [
            { name: 'Io', radius: 0.18, distance: 5.0, speed: 0.7, color: '#e8d56a' },
            { name: 'Europa', radius: 0.16, distance: 6.2, speed: 0.5, color: '#d8d2c0' },
            { name: 'Ganymede', radius: 0.22, distance: 7.6, speed: 0.36, color: '#8e7e6a' },
            { name: 'Callisto', radius: 0.20, distance: 9.4, speed: 0.24, color: '#4a4036' },
        ],
    },
    {
        name: 'Saturn',
        radius: 2.85,
        distance: 160,
        orbitSpeed: 0.027,
        spinSpeed: 0.10,
        axialTilt: 0.466, // ~26.7°
        startAngle: Math.PI * 1.3,
        type: 'saturn',
        rings: { inner: 3.6, outer: 5.6, color: '#d6c79a', opacity: 0.85 },
    },
    {
        name: 'Uranus',
        radius: 1.7,
        distance: 210,
        orbitSpeed: 0.019,
        spinSpeed: -0.08,
        axialTilt: 1.71, // ~98° — sideways
        startAngle: Math.PI * 0.4,
        type: 'uranus',
        rings: { inner: 2.1, outer: 2.7, color: '#5a7a8a', opacity: 0.35 },
    },
    {
        name: 'Neptune',
        radius: 1.65,
        distance: 260,
        orbitSpeed: 0.015,
        spinSpeed: 0.08,
        axialTilt: 0.49, // ~28°
        startAngle: Math.PI * 1.7,
        type: 'neptune',
        rings: { inner: 2.1, outer: 2.55, color: '#2a3a55', opacity: 0.25 },
    },
];

// --- Texture generators ---------------------------------------------------

function makeBandedTexture(stops, options = {}) {
    const { width = 512, height = 256, noise = 0.04, spot } = options;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    stops.forEach((s) => gradient.addColorStop(s.at, s.color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Subtle band streaks
    for (let i = 0; i < 80; i++) {
        const y = Math.random() * height;
        const h = 1 + Math.random() * 4;
        ctx.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * noise})`;
        ctx.fillRect(0, y, width, h);
    }
    for (let i = 0; i < 60; i++) {
        const y = Math.random() * height;
        const h = 1 + Math.random() * 3;
        ctx.fillStyle = `rgba(255,255,255,${0.03 + Math.random() * (noise * 0.6)})`;
        ctx.fillRect(0, y, width, h);
    }

    if (spot) {
        const { x, y, rx, ry, color } = spot;
        ctx.save();
        ctx.translate(x * width, y * height);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
}

function makeRockyTexture(baseColor, accentColor) {
    const width = 512;
    const height = 256;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 180; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const r = 3 + Math.random() * 25;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, `${accentColor}cc`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    for (let i = 0; i < 50; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const r = 2 + Math.random() * 6;
        ctx.fillStyle = `rgba(0,0,0,${0.15 + Math.random() * 0.2})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
}

function texturesForType(p) {
    switch (p.type) {
        case 'rocky':
            return makeRockyTexture(p.baseColor, p.secondary);
        case 'jupiter':
            return makeBandedTexture(
                [
                    { at: 0.00, color: '#c39a6a' },
                    { at: 0.18, color: '#e8c79a' },
                    { at: 0.32, color: '#a87850' },
                    { at: 0.48, color: '#e2b785' },
                    { at: 0.62, color: '#9a6a48' },
                    { at: 0.78, color: '#dfb478' },
                    { at: 1.00, color: '#a8845c' },
                ],
                {
                    noise: 0.08,
                    spot: { x: 0.62, y: 0.6, rx: 1.4, ry: 0.8, color: 'rgba(170, 50, 30, 0.85)' },
                }
            );
        case 'saturn':
            return makeBandedTexture(
                [
                    { at: 0.0, color: '#d6c294' },
                    { at: 0.25, color: '#e8d4a6' },
                    { at: 0.5, color: '#c9b282' },
                    { at: 0.75, color: '#dbc28e' },
                    { at: 1.0, color: '#b89a6a' },
                ],
                { noise: 0.05 }
            );
        case 'uranus':
            return makeBandedTexture(
                [
                    { at: 0.0, color: '#9bcad0' },
                    { at: 0.5, color: '#a8d8de' },
                    { at: 1.0, color: '#7eb3bd' },
                ],
                { noise: 0.025 }
            );
        case 'neptune':
            return makeBandedTexture(
                [
                    { at: 0.0, color: '#2a4d8c' },
                    { at: 0.4, color: '#3a66b5' },
                    { at: 0.6, color: '#284d8c' },
                    { at: 1.0, color: '#1e3a6e' },
                ],
                {
                    noise: 0.05,
                    spot: { x: 0.4, y: 0.45, rx: 1.0, ry: 0.7, color: 'rgba(15, 25, 60, 0.85)' },
                }
            );
        default:
            return null;
    }
}

// --- Visual subcomponents -------------------------------------------------

function Rings({ inner, outer, color, opacity = 0.8 }) {
    const geom = useMemo(() => {
        const g = new THREE.RingGeometry(inner, outer, 96, 1);
        const pos = g.attributes.position;
        const uv = g.attributes.uv;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i);
            const r = v.length();
            uv.setXY(i, (r - inner) / (outer - inner), 1);
        }
        return g;
    }, [inner, outer]);

    const texture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 4;
        const ctx = canvas.getContext('2d');
        const c = new THREE.Color(color);
        const rgb = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`;
        const gradient = ctx.createLinearGradient(0, 0, 256, 0);
        gradient.addColorStop(0.0, `rgba(${rgb},0)`);
        gradient.addColorStop(0.05, `rgba(${rgb},0.4)`);
        gradient.addColorStop(0.25, `rgba(${rgb},0.95)`);
        gradient.addColorStop(0.45, `rgba(${rgb},0.55)`);
        gradient.addColorStop(0.55, `rgba(${rgb},0.85)`);
        gradient.addColorStop(0.75, `rgba(${rgb},0.5)`);
        gradient.addColorStop(0.95, `rgba(${rgb},0.3)`);
        gradient.addColorStop(1.0, `rgba(${rgb},0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 4);

        // Cassini-division-like dark gap
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(170, 0, 6, 4);

        return new THREE.CanvasTexture(canvas);
    }, [color]);

    return (
        <mesh geometry={geom} rotation={[Math.PI / 2, 0, 0]}>
            <meshBasicMaterial
                map={texture}
                color={color}
                side={THREE.DoubleSide}
                transparent
                opacity={opacity}
                depthWrite={false}
            />
        </mesh>
    );
}

function PlanetMoon({ parentRadius, moon, startAngle }) {
    const ref = useRef();
    useFrame(({ clock }) => {
        if (!ref.current) return;
        const t = clock.getElapsedTime();
        const angle = startAngle + t * moon.speed;
        ref.current.position.x = Math.cos(angle) * moon.distance;
        ref.current.position.z = Math.sin(angle) * moon.distance;
        ref.current.position.y = Math.sin(angle * 0.5) * 0.2;
    });
    return (
        <mesh ref={ref}>
            <sphereGeometry args={[moon.radius, 24, 24]} />
            <meshStandardMaterial color={moon.color} roughness={0.95} metalness={0.0} />
        </mesh>
    );
}

function PlanetLabel({ name, offsetY, hovered }) {
    return (
        <Html position={[0, offsetY, 0]} center style={{ pointerEvents: 'none' }}>
            <div
                style={{
                    color: hovered ? '#ffffff' : 'rgba(0, 229, 255, 0.55)',
                    fontSize: '10px',
                    fontFamily: 'Inter, sans-serif',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '2px',
                    whiteSpace: 'nowrap',
                    textShadow: hovered
                        ? '0 0 14px rgba(0, 229, 255, 0.9)'
                        : '0 0 8px rgba(0, 229, 255, 0.4)',
                    userSelect: 'none',
                    transition: 'color 0.2s ease, text-shadow 0.2s ease, transform 0.2s ease',
                    transform: hovered ? 'scale(1.18)' : 'scale(1)',
                }}
            >
                {name}
            </div>
        </Html>
    );
}

function Planet({ data, sunPosition, onClick }) {
    const groupRef = useRef();
    const spinRef = useRef();
    const [hovered, setHovered] = useState(false);

    const texture = useMemo(() => texturesForType(data), [data]);

    useFrame(({ clock }) => {
        const t = clock.getElapsedTime();
        const angle = data.startAngle + t * data.orbitSpeed;
        if (groupRef.current) {
            groupRef.current.position.x = sunPosition[0] + Math.cos(angle) * data.distance;
            groupRef.current.position.z = sunPosition[2] + Math.sin(angle) * data.distance;
            groupRef.current.position.y = sunPosition[1];
        }
        if (spinRef.current) {
            spinRef.current.rotation.y += data.spinSpeed * 0.01;
        }
    });

    const moonStartAngles = useMemo(
        () => (data.moons || []).map((_, i) => (i * Math.PI * 2) / (data.moons.length || 1)),
        [data.moons]
    );

    const handlePointerOver = (e) => {
        e.stopPropagation();
        setHovered(true);
        if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
    };
    const handlePointerOut = (e) => {
        e.stopPropagation();
        setHovered(false);
        if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
    };
    const handleClick = (e) => {
        e.stopPropagation();
        if (onClick) onClick(data.name);
    };

    const labelOffset = Math.max(data.rings?.outer || 0, data.radius) + 0.8;

    return (
        <group ref={groupRef}>
            <group rotation={[0, 0, data.axialTilt]}>
                <mesh
                    ref={spinRef}
                    onClick={handleClick}
                    onPointerOver={handlePointerOver}
                    onPointerOut={handlePointerOut}
                >
                    <sphereGeometry args={[data.radius, 64, 64]} />
                    <meshStandardMaterial
                        map={texture || undefined}
                        color={texture ? '#ffffff' : data.baseColor}
                        roughness={data.type === 'rocky' ? 0.95 : 0.6}
                        metalness={0}
                        emissive={hovered ? new THREE.Color('#00E5FF') : new THREE.Color('#000000')}
                        emissiveIntensity={hovered ? 0.15 : 0}
                    />
                </mesh>
                {data.rings && (
                    <Rings
                        inner={data.rings.inner}
                        outer={data.rings.outer}
                        color={data.rings.color}
                        opacity={data.rings.opacity}
                    />
                )}
            </group>
            <PlanetLabel name={data.name} offsetY={labelOffset} hovered={hovered} />
            {(data.moons || []).map((m, i) => (
                <PlanetMoon
                    key={m.name}
                    parentRadius={data.radius}
                    moon={m}
                    startAngle={moonStartAngles[i]}
                />
            ))}
        </group>
    );
}

function EarthMoon({ earthPosition = [0, 0, 0] }) {
    const ref = useRef();
    useFrame(({ clock }) => {
        if (!ref.current) return;
        const t = clock.getElapsedTime();
        const angle = t * 0.4;
        const r = 2.4;
        ref.current.position.x = earthPosition[0] + Math.cos(angle) * r;
        ref.current.position.z = earthPosition[2] + Math.sin(angle) * r;
        ref.current.position.y = earthPosition[1] + Math.sin(angle * 0.5) * 0.15;
    });
    return (
        <mesh ref={ref}>
            <sphereGeometry args={[0.27, 32, 32]} />
            <meshStandardMaterial color="#c8c2b8" roughness={0.95} metalness={0} />
        </mesh>
    );
}

function OrbitCircle({ sunPosition, radius, opacity = 0.18 }) {
    const points = useMemo(() => {
        const out = [];
        const segments = 192;
        for (let i = 0; i <= segments; i++) {
            const a = (i / segments) * Math.PI * 2;
            out.push([
                sunPosition[0] + Math.cos(a) * radius,
                sunPosition[1],
                sunPosition[2] + Math.sin(a) * radius,
            ]);
        }
        return out;
    }, [sunPosition, radius]);
    return (
        <Line
            points={points}
            color="#5a8eb3"
            lineWidth={0.5}
            transparent
            opacity={opacity}
            dashed
            dashScale={20}
            dashSize={0.4}
            gapSize={0.25}
        />
    );
}

// --- Main component ------------------------------------------------------

export default function SolarSystem({ sunPosition = [-50, 0, 0], onPlanetClick }) {
    return (
        <group>
            {PLANETS.map((p) => (
                <OrbitCircle
                    key={`${p.name}-orbit`}
                    sunPosition={sunPosition}
                    radius={p.distance}
                />
            ))}
            {/* Earth's orbit (Earth itself stays at origin for camera framing) */}
            <OrbitCircle sunPosition={sunPosition} radius={50} opacity={0.22} />

            {PLANETS.map((p) => (
                <Planet
                    key={p.name}
                    data={p}
                    sunPosition={sunPosition}
                    onClick={onPlanetClick}
                />
            ))}

            <EarthMoon earthPosition={[0, 0, 0]} />
        </group>
    );
}
