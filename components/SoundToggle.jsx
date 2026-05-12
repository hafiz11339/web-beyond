'use client';

import { useEffect, useSyncExternalStore } from 'react';
import audio from '@/lib/audio';
import styles from './SoundToggle.module.css';

const STORAGE_KEY = 'jwst.audio.enabled';

const subscribe = (cb) => audio.subscribe(cb);
const getSnapshot = () => audio.isEnabled();
const getServerSnapshot = () => false;

export default function SoundToggle({ profile = 'space' }) {
    const enabled = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    // Restore the persisted preference on first mount.
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === '1') {
            audio.setProfile(profile);
            audio.setEnabled(true);
        }
        // Only run once on mount; profile is captured by the audio engine,
        // and a subsequent profile change is handled by the effect below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Keep the ambient flavour in sync with the current route.
    useEffect(() => {
        audio.setProfile(profile);
    }, [profile]);

    const toggle = () => {
        const next = !enabled;
        audio.setProfile(profile);
        audio.setEnabled(next);
        if (typeof window !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
        }
    };

    return (
        <button
            className={`${styles.toggle} ${enabled ? styles.on : ''}`}
            onClick={toggle}
            aria-label={enabled ? 'Mute audio' : 'Enable audio'}
            title={enabled ? 'Mute audio' : 'Enable audio'}
        >
            <span className={styles.icon}>{enabled ? '🔊' : '🔈'}</span>
            <span className={styles.label}>{enabled ? 'Sound On' : 'Silent'}</span>
        </button>
    );
}
