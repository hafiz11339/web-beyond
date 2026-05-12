'use client';

import { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Html } from '@react-three/drei';
import * as THREE from 'three';

function AtmosphereGlow() {
    const materialRef = useRef();

    const shaderMaterial = useMemo(() => {
        return new THREE.ShaderMaterial({
            vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
            fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          // max(0.0, ...) keeps pow() finite when the camera ends up
          // inside this BackSide sphere — otherwise NaN → black pixels.
          float intensity = pow(max(0.0, 0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 4.0);
          vec3 atmosphere = vec3(0.3, 0.6, 1.0) * intensity;
          gl_FragColor = vec4(atmosphere, intensity * 0.6);
        }
      `,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            transparent: true,
            depthWrite: false,
        });
    }, []);

    return (
        <mesh scale={[1.15, 1.15, 1.15]}>
            <sphereGeometry args={[1, 64, 64]} />
            <primitive object={shaderMaterial} attach="material" />
        </mesh>
    );
}

export default function Earth({ onClick }) {
    const earthRef = useRef();
    const cloudsRef = useRef();
    const [hovered, setHovered] = useState(false);

    // Generate procedural Earth colors
    const earthTexture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        // Ocean base
        const gradient = ctx.createLinearGradient(0, 0, 0, 512);
        gradient.addColorStop(0, '#1a3a5c');
        gradient.addColorStop(0.3, '#1e4d6b');
        gradient.addColorStop(0.5, '#1a5276');
        gradient.addColorStop(0.7, '#1e4d6b');
        gradient.addColorStop(1, '#1a3a5c');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 1024, 512);

        // Polar ice caps
        const polarGrad1 = ctx.createRadialGradient(512, 0, 0, 512, 0, 300);
        polarGrad1.addColorStop(0, 'rgba(220, 230, 240, 0.9)');
        polarGrad1.addColorStop(0.3, 'rgba(200, 215, 230, 0.5)');
        polarGrad1.addColorStop(1, 'rgba(200, 215, 230, 0.0)');
        ctx.fillStyle = polarGrad1;
        ctx.fillRect(0, 0, 1024, 200);

        const polarGrad2 = ctx.createRadialGradient(512, 512, 0, 512, 512, 250);
        polarGrad2.addColorStop(0, 'rgba(230, 235, 245, 0.95)');
        polarGrad2.addColorStop(0.4, 'rgba(200, 215, 230, 0.4)');
        polarGrad2.addColorStop(1, 'rgba(200, 215, 230, 0.0)');
        ctx.fillStyle = polarGrad2;
        ctx.fillRect(0, 312, 1024, 200);

        // Continent-like landmasses
        const landColor = '#2d5a27';
        const desertColor = '#8B7355';
        ctx.fillStyle = landColor;

        // North America-ish
        ctx.beginPath();
        ctx.moveTo(180, 120); ctx.bezierCurveTo(200, 100, 280, 90, 300, 120);
        ctx.bezierCurveTo(320, 150, 310, 200, 280, 230);
        ctx.bezierCurveTo(250, 260, 220, 250, 200, 220);
        ctx.bezierCurveTo(170, 180, 160, 140, 180, 120);
        ctx.fill();

        // South America-ish
        ctx.beginPath();
        ctx.moveTo(280, 260); ctx.bezierCurveTo(300, 250, 320, 270, 310, 310);
        ctx.bezierCurveTo(300, 370, 280, 400, 270, 380);
        ctx.bezierCurveTo(260, 340, 265, 290, 280, 260);
        ctx.fill();

        // Europe/Africa-ish
        ctx.beginPath();
        ctx.moveTo(480, 130); ctx.bezierCurveTo(510, 120, 540, 130, 530, 170);
        ctx.bezierCurveTo(520, 200, 500, 190, 490, 170);
        ctx.bezierCurveTo(480, 150, 470, 140, 480, 130);
        ctx.fill();

        // Africa
        ctx.fillStyle = desertColor;
        ctx.beginPath();
        ctx.moveTo(490, 200); ctx.bezierCurveTo(530, 190, 560, 210, 550, 260);
        ctx.bezierCurveTo(540, 310, 520, 350, 500, 340);
        ctx.bezierCurveTo(480, 320, 470, 270, 480, 230);
        ctx.bezierCurveTo(485, 210, 490, 200, 490, 200);
        ctx.fill();

        // Asia-ish
        ctx.fillStyle = landColor;
        ctx.beginPath();
        ctx.moveTo(560, 100); ctx.bezierCurveTo(620, 80, 720, 100, 760, 140);
        ctx.bezierCurveTo(800, 180, 780, 220, 730, 230);
        ctx.bezierCurveTo(680, 240, 620, 220, 580, 190);
        ctx.bezierCurveTo(550, 160, 540, 120, 560, 100);
        ctx.fill();

        // Australia-ish
        ctx.fillStyle = desertColor;
        ctx.beginPath();
        ctx.moveTo(740, 300); ctx.bezierCurveTo(780, 280, 820, 290, 810, 330);
        ctx.bezierCurveTo(800, 360, 770, 370, 750, 350);
        ctx.bezierCurveTo(730, 330, 720, 310, 740, 300);
        ctx.fill();

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        return texture;
    }, []);

    // Cloud texture
    const cloudTexture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        ctx.clearRect(0, 0, 1024, 512);

        // Random cloud swirls
        for (let i = 0; i < 60; i++) {
            const x = Math.random() * 1024;
            const y = Math.random() * 512;
            const r = 20 + Math.random() * 80;
            const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
            grad.addColorStop(0, `rgba(255, 255, 255, ${0.15 + Math.random() * 0.2})`);
            grad.addColorStop(0.5, `rgba(255, 255, 255, ${0.05 + Math.random() * 0.1})`);
            grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.transparent = true;
        return texture;
    }, []);

    useFrame((_, delta) => {
        if (earthRef.current) {
            earthRef.current.rotation.y += delta * 0.05;
        }
        if (cloudsRef.current) {
            cloudsRef.current.rotation.y += delta * 0.07;
        }
    });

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
        if (onClick) onClick('Earth');
    };

    return (
        <group>
            {/* Earth sphere */}
            <Sphere
                ref={earthRef}
                args={[1, 64, 64]}
                onClick={handleClick}
                onPointerOver={handlePointerOver}
                onPointerOut={handlePointerOut}
            >
                <meshPhongMaterial
                    map={earthTexture}
                    specularMap={earthTexture}
                    specular={new THREE.Color(0x333333)}
                    shininess={15}
                    emissive={hovered ? new THREE.Color('#00E5FF') : new THREE.Color('#000000')}
                    emissiveIntensity={hovered ? 0.15 : 0}
                />
            </Sphere>

            {/* Cloud layer */}
            <Sphere ref={cloudsRef} args={[1.01, 64, 64]}>
                <meshPhongMaterial
                    map={cloudTexture}
                    transparent
                    opacity={0.4}
                    depthWrite={false}
                />
            </Sphere>

            {/* Atmosphere glow */}
            <AtmosphereGlow />

            {/* Label */}
            <Html position={[0, 1.8, 0]} center style={{ pointerEvents: 'none' }}>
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
                    Earth
                </div>
            </Html>
        </group>
    );
}
