'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import HUD from '@/components/HUD';
import ImageGallery from '@/components/ImageGallery';
import TelescopeDetail from '@/components/TelescopeDetail';
import PlanetDetail from '@/components/PlanetDetail';
import SoundToggle from '@/components/SoundToggle';
import audio from '@/lib/audio';

const Scene = dynamic(() => import('@/components/Scene'), {
  ssr: false,
  loading: () => null,
});

export default function Home() {
  const [loaded, setLoaded] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedPlanet, setSelectedPlanet] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {/* Loading Screen */}
      <div className={`loading-screen ${loaded ? 'loaded' : ''}`}>
        <div className="loading-logo">🔭</div>
        <div className="loading-text">JWST Tracker</div>
        <div className="loading-bar">
          <div className="loading-bar-fill" />
        </div>
      </div>

      {/* Main App */}
      <div className="app-container">
        {/* 3D Canvas */}
        <div className="canvas-wrapper">
          <Scene
            onTelescopeClick={() => {
              audio.playWoosh();
              setDetailOpen(true);
            }}
            onPlanetClick={(name) => {
              audio.playPlanetSound(name);
              setSelectedPlanet(name);
            }}
            paused={detailOpen || Boolean(selectedPlanet)}
            focusedPlanet={selectedPlanet}
          />
        </div>

        {/* Vignette overlay */}
        <div className="vignette" />

        {/* Corner decorations */}
        <div className="corner-decoration top-right" />
        <div className="corner-decoration bottom-left" />

        {/* UI Overlay */}
        <div className="ui-overlay">
          <HUD />
          <ImageGallery />
          <Link href="/blackhole" className="blackhole-link">
            <span className="blackhole-link-icon">⚫</span>
            <span className="blackhole-link-text">Sagittarius A*</span>
          </Link>
          <SoundToggle profile="space" />
        </div>

        {/* Telescope detail modal */}
        <TelescopeDetail open={detailOpen} onClose={() => setDetailOpen(false)} />

        {/* Planet detail modal */}
        <PlanetDetail
          planetName={selectedPlanet}
          onClose={() => setSelectedPlanet(null)}
        />
      </div>
    </>
  );
}
