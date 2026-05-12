'use client';

import { useState, useEffect } from 'react';
import { getJWSTData, JWST_SPECS } from '@/lib/orbitalData';
import styles from './HUD.module.css';

export default function HUD() {
    const [data, setData] = useState(null);
    const [activeTab, setActiveTab] = useState('position');

    useEffect(() => {
        const update = () => setData(getJWSTData());
        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, []);

    if (!data) return null;

    return (
        <div className={styles.hud}>
            {/* Title */}
            <div className={styles.title}>
                <div className={styles.statusDot} />
                <div>
                    <h1 className={styles.titleText}>James Webb Space Telescope</h1>
                    <p className={styles.subtitle}>Real-Time Position Tracker</p>
                </div>
            </div>

            {/* Tabs */}
            <div className={styles.tabs}>
                {['position', 'mission', 'specs'].map((tab) => (
                    <button
                        key={tab}
                        className={`${styles.tab} ${activeTab === tab ? styles.tabActive : ''}`}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                ))}
            </div>

            {/* Position Tab */}
            {activeTab === 'position' && (
                <div className={styles.dataGrid}>
                    <DataRow
                        label="Distance from Earth"
                        value={`${data.distanceFromEarthKm.toLocaleString()} km`}
                        sub={`${data.distanceFromEarthMiles.toLocaleString()} miles`}
                        icon="🌍"
                    />
                    <DataRow
                        label="Distance from Sun"
                        value={`${data.distanceFromSunAU} AU`}
                        sub={`${data.distanceFromSunKm.toLocaleString()} km`}
                        icon="☀️"
                    />
                    <DataRow
                        label="Orbital Speed"
                        value={`${data.orbitalSpeedKms} km/s`}
                        sub={`${data.orbitalSpeedMph.toLocaleString()} mph`}
                        icon="🚀"
                    />
                    <DataRow
                        label="Orbit"
                        value="Sun-Earth L2 Halo"
                        sub={`Period: ${data.haloOrbitPeriodDays} days`}
                        icon="🔄"
                    />
                    <DataRow
                        label="Cold Side Temp"
                        value={`${data.coldSideTemp}°C`}
                        sub="-387°F"
                        icon="❄️"
                    />
                    <DataRow
                        label="Hot Side Temp"
                        value={`${data.hotSideTemp}°C`}
                        sub="185°F"
                        icon="🔥"
                    />
                </div>
            )}

            {/* Mission Tab */}
            {activeTab === 'mission' && (
                <div className={styles.dataGrid}>
                    <DataRow
                        label="Status"
                        value={data.status}
                        sub=""
                        icon="✅"
                        highlight
                    />
                    <DataRow
                        label="Mission Elapsed"
                        value={data.missionElapsedFormatted}
                        sub={`Since ${new Date(data.launchDate).toLocaleDateString()}`}
                        icon="⏱️"
                    />
                    <DataRow
                        label="Launch Date"
                        value="Dec 25, 2021"
                        sub="Ariane 5 ECA · Kourou, French Guiana"
                        icon="📅"
                    />
                    <DataRow
                        label="L2 Arrival"
                        value="Jan 24, 2022"
                        sub="30 days after launch"
                        icon="🎯"
                    />
                    <DataRow
                        label="Design Lifetime"
                        value={`${JWST_SPECS.design_lifetime_years} years`}
                        sub="Fuel for 20+ years"
                        icon="🔋"
                    />
                    <DataRow
                        label="Mass"
                        value={`${JWST_SPECS.mass_kg.toLocaleString()} kg`}
                        sub="~14,300 lbs"
                        icon="⚖️"
                    />
                </div>
            )}

            {/* Specs Tab */}
            {activeTab === 'specs' && (
                <div className={styles.dataGrid}>
                    <DataRow
                        label="Primary Mirror"
                        value={`${JWST_SPECS.mirror_diameter_m}m diameter`}
                        sub={`${JWST_SPECS.mirror_segments} ${JWST_SPECS.mirror_material} segments`}
                        icon="🪞"
                    />
                    <DataRow
                        label="Sunshield"
                        value={JWST_SPECS.sunshield_size}
                        sub={`${JWST_SPECS.sunshield_layers} layers of ${JWST_SPECS.sunshield_material}`}
                        icon="🛡️"
                    />
                    <DataRow
                        label="Wavelength Range"
                        value={JWST_SPECS.wavelength_range}
                        sub="Near to Mid-Infrared"
                        icon="🌈"
                    />
                    {JWST_SPECS.instruments.map((inst) => (
                        <DataRow
                            key={inst.name}
                            label={inst.name}
                            value={inst.desc}
                            sub={inst.range}
                            icon="🔬"
                        />
                    ))}
                </div>
            )}

            {/* Footer */}
            <div className={styles.footer}>
                <span>Data computed from known orbital parameters</span>
                <span>Images via jwstapi.com</span>
            </div>
        </div>
    );
}

function DataRow({ label, value, sub, icon, highlight }) {
    return (
        <div className={`${styles.dataRow} ${highlight ? styles.dataRowHighlight : ''}`}>
            <span className={styles.dataIcon}>{icon}</span>
            <div className={styles.dataContent}>
                <span className={styles.dataLabel}>{label}</span>
                <span className={styles.dataValue}>{value}</span>
                {sub && <span className={styles.dataSub}>{sub}</span>}
            </div>
        </div>
    );
}
