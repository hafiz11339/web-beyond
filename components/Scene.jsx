'use client';

import { Suspense, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, PerspectiveCamera } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import Earth from './Earth';
import Sun from './Sun';
import JWST from './JWST';
import OrbitPath from './OrbitPath';
import SolarSystem from './SolarSystem';
import CameraController from './CameraController';

const SUN_POSITION = [-50, 0, 0];

function SceneContent({ onTelescopeClick, onPlanetClick, paused, focusedPlanet }) {
    const controlsRef = useRef();
    return (
        <>
            {/* Camera — explicit near/far so the starfield (at ~1300) fits
                comfortably inside the far plane. */}
            <PerspectiveCamera
                makeDefault
                position={[3, 2, 8]}
                fov={50}
                near={0.5}
                far={2500}
            />

            {/* Controls */}
            <OrbitControls
                ref={controlsRef}
                enablePan={true}
                enableZoom={true}
                enableRotate={true}
                minDistance={1}
                maxDistance={600}
                autoRotate={!paused}
                autoRotateSpeed={0.3}
                dampingFactor={0.05}
                enableDamping
            />

            {/* Camera fly-to controller */}
            <CameraController
                focusedPlanet={focusedPlanet}
                sunPosition={SUN_POSITION}
                controlsRef={controlsRef}
            />

            {/* Ambient light */}
            <ambientLight intensity={0.06} color="#4466aa" />

            {/* Stars background — sized so the camera is always *inside*
                the shell (inner edge at ~800, camera max orbit at 600) and
                the outer edge is well within the camera far plane. */}
            <Stars
                radius={1300}
                depth={500}
                count={20000}
                factor={6}
                saturation={0.2}
                fade
                speed={0.5}
            />

            {/* Sun (centerpiece of the solar system) */}
            <Sun position={SUN_POSITION} radius={5} />

            {/* All other planets, rings, moons */}
            <SolarSystem sunPosition={SUN_POSITION} onPlanetClick={onPlanetClick} />

            {/* Earth (kept at origin so JWST tracker stays the focal point) */}
            <Earth onClick={onPlanetClick} />

            {/* JWST */}
            <JWST basePosition={[6, 0.2, 0]} onClick={onTelescopeClick} />

            {/* Orbit visualization */}
            <OrbitPath l2Position={[6, 0.2, 0]} />

            {/* Fill light from the Sun direction so Earth still reads nicely */}
            <directionalLight
                position={SUN_POSITION}
                intensity={1.2}
                color="#FFF8E7"
            />

            {/* Post-processing — bloom picks up the Sun, glow shells,
                JWST mirrors, planet emissive on hover. */}
            <EffectComposer multisampling={0}>
                <Bloom
                    intensity={0.55}
                    luminanceThreshold={0.28}
                    luminanceSmoothing={0.9}
                    mipmapBlur
                />
            </EffectComposer>
        </>
    );
}

export default function Scene({
    onTelescopeClick,
    onPlanetClick,
    paused = false,
    focusedPlanet = null,
}) {
    return (
        <div style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}>
            <Canvas
                gl={{
                    antialias: true,
                    alpha: false,
                    powerPreference: 'high-performance',
                }}
                style={{ background: '#000008' }}
            >
                <Suspense fallback={null}>
                    <SceneContent
                        onTelescopeClick={onTelescopeClick}
                        onPlanetClick={onPlanetClick}
                        paused={paused}
                        focusedPlanet={focusedPlanet}
                    />
                </Suspense>
            </Canvas>
        </div>
    );
}
