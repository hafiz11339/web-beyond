'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function Sun({ position = [-50, 0, 0], radius = 5 }) {
    const glowRef = useRef();
    const coronaRef = useRef();
    const haloRef = useRef();

    const coronaMaterial = useMemo(() => {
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
          // max(0.0, ...) prevents NaN from pow() when the camera is
          // inside this BackSide sphere (negative base → NaN → black pixels).
          float intensity = pow(max(0.0, 0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.5);
          vec3 color = vec3(1.0, 0.78, 0.32) * intensity;
          gl_FragColor = vec4(color, intensity * 0.7);
        }
      `,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            transparent: true,
            depthWrite: false,
        });
    }, []);

    const farHaloMaterial = useMemo(() => {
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
          float intensity = pow(max(0.0, 0.58 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 1.6);
          vec3 color = vec3(1.0, 0.62, 0.22) * intensity;
          gl_FragColor = vec4(color, intensity * 0.35);
        }
      `,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            transparent: true,
            depthWrite: false,
        });
    }, []);

    useFrame(({ clock }, delta) => {
        const t = clock.getElapsedTime();
        if (glowRef.current) {
            glowRef.current.rotation.z += delta * 0.02;
            const pulse = 1 + Math.sin(t * 1.4) * 0.03;
            glowRef.current.scale.setScalar(1.25 * pulse);
        }
        if (coronaRef.current) {
            const pulse = 1 + Math.sin(t * 0.8) * 0.04;
            coronaRef.current.scale.setScalar(1.9 * pulse);
        }
        if (haloRef.current) {
            const pulse = 1 + Math.sin(t * 0.5) * 0.05;
            haloRef.current.scale.setScalar(3.6 * pulse);
        }
    });

    return (
        <group position={position}>
            {/* Sun core */}
            <mesh>
                <sphereGeometry args={[radius, 48, 48]} />
                <meshBasicMaterial color="#FFF4D0" toneMapped={false} />
            </mesh>

            {/* Inner glow */}
            <mesh ref={glowRef} scale={[1.25, 1.25, 1.25]}>
                <sphereGeometry args={[radius, 32, 32]} />
                <meshBasicMaterial
                    color="#FFCD55"
                    transparent
                    opacity={0.35}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                />
            </mesh>

            {/* Corona */}
            <mesh ref={coronaRef} scale={[1.9, 1.9, 1.9]}>
                <sphereGeometry args={[radius, 32, 32]} />
                <primitive object={coronaMaterial} attach="material" />
            </mesh>

            {/* Far halo */}
            <mesh ref={haloRef} scale={[3.6, 3.6, 3.6]}>
                <sphereGeometry args={[radius, 24, 24]} />
                <primitive object={farHaloMaterial} attach="material" />
            </mesh>

            {/* Point light from Sun — illuminates planets */}
            <pointLight
                color="#FFF4D0"
                intensity={3.5}
                distance={800}
                decay={0.8}
            />
        </group>
    );
}
