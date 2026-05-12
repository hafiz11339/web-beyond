'use client';

import Link from 'next/link';
import styles from './BlackHoleControls.module.css';

export default function BlackHoleControls({
    onDrop,
    consumedCount,
    activeCount,
}) {
    return (
        <>
            {/* Title block */}
            <div className={styles.titleBlock}>
                <div className={styles.titleRow}>
                    <span className={styles.titleIcon}>⚫</span>
                    <div>
                        <h1 className={styles.title}>Sagittarius A*</h1>
                        <p className={styles.subtitle}>Milky Way · Supermassive Black Hole</p>
                    </div>
                </div>
                <Link href="/" className={styles.backLink}>
                    ← Back to JWST Tracker
                </Link>
            </div>

            {/* Drop controls */}
            <div className={styles.controls}>
                <div className={styles.controlsHeader}>
                    <span className={styles.controlsLabel}>Feed Sgr A*</span>
                </div>
                <div className={styles.buttons}>
                    <button
                        className={styles.dropBtn}
                        onClick={() => onDrop('planet')}
                    >
                        <span className={styles.btnIcon}>🌍</span>
                        <span className={styles.btnText}>Drop Planet</span>
                    </button>
                    <button
                        className={styles.dropBtn}
                        onClick={() => onDrop('star')}
                    >
                        <span className={styles.btnIcon}>⭐</span>
                        <span className={styles.btnText}>Drop Star</span>
                    </button>
                    <button
                        className={styles.dropBtn}
                        onClick={() => onDrop('asteroid')}
                    >
                        <span className={styles.btnIcon}>🪨</span>
                        <span className={styles.btnText}>Drop Asteroid</span>
                    </button>
                </div>

                <div className={styles.statsRow}>
                    <Stat label="In Flight" value={activeCount} />
                    <Stat label="Consumed" value={consumedCount} highlight />
                </div>
            </div>

            <div className={styles.hint}>
                Drag to orbit · Scroll to zoom
            </div>
        </>
    );
}

function Stat({ label, value, highlight }) {
    return (
        <div className={`${styles.stat} ${highlight ? styles.statHighlight : ''}`}>
            <span className={styles.statLabel}>{label}</span>
            <span className={styles.statValue}>{value}</span>
        </div>
    );
}
