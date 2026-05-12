'use client';

import { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import BlackHoleControls from '@/components/BlackHoleControls';
import { spawnObject, nextId } from '@/components/BlackHoleScene';
import SoundToggle from '@/components/SoundToggle';
import audio from '@/lib/audio';

const BlackHoleScene = dynamic(() => import('@/components/BlackHoleScene'), {
    ssr: false,
    loading: () => null,
});

export default function BlackHolePage() {
    const [objects, setObjects] = useState([]);
    const [flashes, setFlashes] = useState([]);
    const [consumedCount, setConsumedCount] = useState(0);
    const [lastConsumedAt, setLastConsumedAt] = useState(0);

    const handleDrop = useCallback((kind) => {
        audio.playClick();
        setObjects((prev) => [...prev, spawnObject(kind)]);
    }, []);

    const handleConsumed = useCallback((id, position) => {
        audio.playSingularity();
        setObjects((prev) => prev.filter((o) => o.id !== id));
        const flashId = nextId();
        setFlashes((prev) => [
            ...prev,
            {
                id: flashId,
                position,
                onDone: () =>
                    setFlashes((curr) => curr.filter((f) => f.id !== flashId)),
            },
        ]);
        setConsumedCount((c) => c + 1);
        setLastConsumedAt(Date.now());
    }, []);

    return (
        <div className="app-container">
            <div className="canvas-wrapper">
                <BlackHoleScene
                    objects={objects}
                    flashes={flashes}
                    onConsumed={handleConsumed}
                    lastConsumedAt={lastConsumedAt}
                />
            </div>

            <div className="vignette" />
            <div className="corner-decoration top-right" />
            <div className="corner-decoration bottom-left" />

            <div className="ui-overlay">
                <BlackHoleControls
                    onDrop={handleDrop}
                    consumedCount={consumedCount}
                    activeCount={objects.length}
                />
                <SoundToggle profile="gravity" />
            </div>
        </div>
    );
}
