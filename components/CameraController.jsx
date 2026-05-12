'use client';

import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PLANETS } from './SolarSystem';

const EARTH_RADIUS = 1;

function getPlanetWorldPosition(name, sunPosition, time, out) {
    if (name === 'Earth') return out.set(0, 0, 0);
    const p = PLANETS.find((x) => x.name === name);
    if (!p) return out.set(0, 0, 0);
    const angle = p.startAngle + time * p.orbitSpeed;
    return out.set(
        sunPosition[0] + Math.cos(angle) * p.distance,
        sunPosition[1],
        sunPosition[2] + Math.sin(angle) * p.distance
    );
}

function getPlanetRadius(name) {
    if (name === 'Earth') return EARTH_RADIUS;
    const p = PLANETS.find((x) => x.name === name);
    return p ? p.radius : 1;
}

export default function CameraController({ focusedPlanet, sunPosition, controlsRef }) {
    const { camera } = useThree();
    const planetPos = useRef(new THREE.Vector3()).current;
    const desiredCamPos = useRef(new THREE.Vector3()).current;
    const flyingRef = useRef(false);

    // When a planet is newly focused, start a fresh fly-in by re-enabling
    // camera.position overrides until we converge on the target.
    useEffect(() => {
        if (focusedPlanet) flyingRef.current = true;
    }, [focusedPlanet]);

    useFrame(({ clock }, delta) => {
        // When the modal closes (focusedPlanet === null) we deliberately do
        // nothing — the camera stays exactly where it is and the user keeps
        // their view. OrbitControls remains in user-driven mode.
        if (!focusedPlanet) return;

        const t = clock.getElapsedTime();
        const ctrl = controlsRef.current;
        const lerpFactor = Math.min(1, delta * 3);

        // Track the (moving) planet's position every frame so the camera
        // follows it as it continues to orbit.
        getPlanetWorldPosition(focusedPlanet, sunPosition, t, planetPos);
        const r = getPlanetRadius(focusedPlanet);

        // Camera offset: in front and slightly above the planet, scaled by
        // radius so big planets get framed at a reasonable distance.
        desiredCamPos.set(
            planetPos.x + r * 1.2,
            planetPos.y + r * 1.6,
            planetPos.z + r * 4.0
        );

        if (ctrl) {
            ctrl.target.lerp(planetPos, Math.min(1, delta * 4));
        }

        if (flyingRef.current) {
            camera.position.lerp(desiredCamPos, lerpFactor);
            if (camera.position.distanceTo(desiredCamPos) < r * 0.4 + 0.3) {
                flyingRef.current = false;
            }
        }
        if (ctrl) ctrl.update();
    });

    return null;
}
