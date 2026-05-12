'use client';

import { useEffect, useState } from 'react';
import { getJWSTData } from '@/lib/orbitalData';
import styles from './TelescopeDetail.module.css';

const FALLBACK_THUMB =
    'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect fill="%23000010" width="200" height="200"/><text fill="%2300E5FF" x="50%" y="50%" text-anchor="middle" dy=".3em" font-size="60">🔭</text></svg>';

function formatUTC(date) {
    const h = String(date.getUTCHours()).padStart(2, '0');
    const m = String(date.getUTCMinutes()).padStart(2, '0');
    const s = String(date.getUTCSeconds()).padStart(2, '0');
    return `${h}:${m}:${s} UTC`;
}

export default function TelescopeDetail({ open, onClose }) {
    const [latest, setLatest] = useState(null);
    const [imgLoading, setImgLoading] = useState(true);
    const [imgError, setImgError] = useState(false);
    const [data, setData] = useState(null);
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        let cancelled = false;
        async function loadLatest() {
            try {
                const res = await fetch('/api/jwst-images');
                const items = await res.json();
                if (cancelled) return;
                setLatest(Array.isArray(items) && items.length ? items[0] : null);
            } catch {
                if (!cancelled) setImgError(true);
            } finally {
                if (!cancelled) setImgLoading(false);
            }
        }
        loadLatest();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!open) return;
        const update = () => {
            setData(getJWSTData());
            setNow(new Date());
        };
        update();
        const id = setInterval(update, 1000);
        return () => clearInterval(id);
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) return null;

    const targetLabel =
        latest?.details?.description ||
        latest?.observation_id ||
        'Deep field observation';
    const programLabel = latest?.program ? `PROG ${latest.program}` : 'PROG ---';
    const instruments = latest?.instruments?.length
        ? latest.instruments.map((i) => i.instrument).join(' / ')
        : 'NIRCAM';

    return (
        <div className={styles.feed} onClick={onClose}>
            {/* Scanline & vignette overlays */}
            <div className={styles.scanlines} aria-hidden />
            <div className={styles.vignette} aria-hidden />

            {/* Top status bar */}
            <div
                className={styles.topBar}
                onClick={(e) => e.stopPropagation()}
            >
                <div className={styles.live}>
                    <span className={styles.recDot} />
                    <span className={styles.liveLabel}>LIVE FEED</span>
                    <span className={styles.divider}>·</span>
                    <span className={styles.instrument}>{instruments}</span>
                </div>
                <div className={styles.signalCluster}>
                    <span className={styles.signalLabel}>SIG</span>
                    <span className={styles.signalBars}>
                        <span className={styles.bar} style={{ height: '40%' }} />
                        <span className={styles.bar} style={{ height: '60%' }} />
                        <span className={styles.bar} style={{ height: '80%' }} />
                        <span className={styles.bar} style={{ height: '100%' }} />
                    </span>
                    <span className={styles.timestamp}>{formatUTC(now)}</span>
                </div>
                <button
                    className={styles.close}
                    onClick={onClose}
                    aria-label="Close feed"
                >
                    ✕
                </button>
            </div>

            {/* Main viewport */}
            <div
                className={styles.viewport}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Image frame */}
                <div className={styles.imageFrame}>
                    {imgLoading ? (
                        <div className={styles.acquiring}>
                            <div className={styles.spinner} />
                            <span className={styles.acquiringText}>
                                ACQUIRING SIGNAL...
                            </span>
                        </div>
                    ) : (
                        <img
                            src={
                                imgError || !latest
                                    ? FALLBACK_THUMB
                                    : latest.location || latest.thumbnail
                            }
                            alt={targetLabel}
                            className={styles.feedImage}
                            onError={() => setImgError(true)}
                        />
                    )}

                    {/* Viewfinder corner brackets */}
                    <span className={`${styles.bracket} ${styles.tl}`} />
                    <span className={`${styles.bracket} ${styles.tr}`} />
                    <span className={`${styles.bracket} ${styles.bl}`} />
                    <span className={`${styles.bracket} ${styles.br}`} />

                    {/* Crosshair */}
                    <div className={styles.crosshair}>
                        <span className={styles.crosshairH} />
                        <span className={styles.crosshairV} />
                        <span className={styles.crosshairCircle} />
                    </div>

                    {/* Side reticles */}
                    <div className={`${styles.reticle} ${styles.reticleLeft}`}>
                        <span className={styles.tick} />
                        <span className={styles.tick} />
                        <span className={`${styles.tick} ${styles.tickMain}`} />
                        <span className={styles.tick} />
                        <span className={styles.tick} />
                    </div>
                    <div className={`${styles.reticle} ${styles.reticleBottom}`}>
                        <span className={styles.tick} />
                        <span className={styles.tick} />
                        <span className={`${styles.tick} ${styles.tickMain}`} />
                        <span className={styles.tick} />
                        <span className={styles.tick} />
                    </div>
                </div>

                {/* Target label overlay */}
                <div className={styles.targetLabel}>
                    <span className={styles.targetTag}>TARGET</span>
                    <span className={styles.targetName}>{targetLabel}</span>
                </div>
            </div>

            {/* Bottom telemetry strip */}
            <div
                className={styles.bottomBar}
                onClick={(e) => e.stopPropagation()}
            >
                <Telemetry label="Program" value={programLabel} />
                <Telemetry
                    label="Distance · Earth"
                    value={
                        data ? `${data.distanceFromEarthKm.toLocaleString()} km` : '—'
                    }
                />
                <Telemetry
                    label="Velocity"
                    value={data ? `${data.orbitalSpeedKms} km/s` : '—'}
                    sub={data ? `${data.orbitalSpeedMph.toLocaleString()} mph` : ''}
                />
                <Telemetry
                    label="Cold Side"
                    value={data ? `${data.coldSideTemp}°C` : '—'}
                    accent="cold"
                />
                <Telemetry
                    label="Hot Side"
                    value={data ? `${data.hotSideTemp}°C` : '—'}
                    accent="hot"
                />
                <Telemetry
                    label="Mission T+"
                    value={data ? data.missionElapsedFormatted : '—'}
                />
            </div>
        </div>
    );
}

function Telemetry({ label, value, sub, accent }) {
    return (
        <div
            className={`${styles.telemetry} ${
                accent === 'cold'
                    ? styles.telemetryCold
                    : accent === 'hot'
                    ? styles.telemetryHot
                    : ''
            }`}
        >
            <span className={styles.telemetryLabel}>{label}</span>
            <span className={styles.telemetryValue}>{value}</span>
            {sub && <span className={styles.telemetrySub}>{sub}</span>}
        </div>
    );
}
