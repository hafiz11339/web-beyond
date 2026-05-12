'use client';

import { useEffect } from 'react';
import { PLANET_INFO } from '@/lib/planetData';
import styles from './PlanetDetail.module.css';

export default function PlanetDetail({ planetName, onClose }) {
    const open = Boolean(planetName);
    const info = planetName ? PLANET_INFO[planetName] : null;

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open || !info) return null;

    return (
        <div className={styles.backdrop} onClick={onClose}>
            <div className={styles.card} onClick={(e) => e.stopPropagation()}>
                <button className={styles.close} onClick={onClose} aria-label="Close">
                    ✕
                </button>

                <div className={styles.header}>
                    <span className={styles.emoji}>{info.emoji}</span>
                    <div>
                        <h2 className={styles.title}>{info.name}</h2>
                        <p className={styles.subtitle}>{info.type}</p>
                    </div>
                </div>

                <p className={styles.description}>{info.description}</p>

                <div className={styles.statGrid}>
                    <Stat icon="☀️" label="From Sun" value={info.distanceFromSun} />
                    <Stat
                        icon="📏"
                        label="Diameter"
                        value={`${info.diameterKm.toLocaleString()} km`}
                    />
                    <Stat icon="🌗" label="Day" value={info.dayLength} />
                    <Stat icon="🗓️" label="Year" value={info.yearLength} />
                </div>

                <div className={styles.moonSection}>
                    <div className={styles.moonHeader}>
                        <span className={styles.moonIcon}>🌙</span>
                        <div>
                            <span className={styles.moonLabel}>Moons</span>
                            <span className={styles.moonCount}>{info.moonCount}</span>
                        </div>
                    </div>
                    {info.notableMoons.length > 0 ? (
                        <ul className={styles.moonList}>
                            {info.notableMoons.map((m) => (
                                <li key={m} className={styles.moonItem}>
                                    {m}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className={styles.noMoons}>No known moons</p>
                    )}
                </div>
            </div>
        </div>
    );
}

function Stat({ icon, label, value }) {
    return (
        <div className={styles.stat}>
            <span className={styles.statIcon}>{icon}</span>
            <div className={styles.statText}>
                <span className={styles.statLabel}>{label}</span>
                <span className={styles.statValue}>{value}</span>
            </div>
        </div>
    );
}
