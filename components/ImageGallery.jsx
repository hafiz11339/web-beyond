'use client';

import { useState, useEffect } from 'react';
import styles from './ImageGallery.module.css';

export default function ImageGallery() {
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedImage, setSelectedImage] = useState(null);
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        async function loadImages() {
            try {
                const res = await fetch('/api/jwst-images');
                const data = await res.json();
                setImages(data);
            } catch (err) {
                console.error('Failed to load images:', err);
            } finally {
                setLoading(false);
            }
        }
        loadImages();
    }, []);

    const toggleGallery = () => setIsOpen(!isOpen);

    const openImage = (img) => setSelectedImage(img);
    const closeImage = () => setSelectedImage(null);

    return (
        <>
            {/* Toggle button */}
            <button className={styles.toggleBtn} onClick={toggleGallery}>
                <span className={styles.toggleIcon}>{isOpen ? '✕' : '🔭'}</span>
                <span className={styles.toggleText}>{isOpen ? 'Close' : 'Gallery'}</span>
            </button>

            {/* Gallery panel */}
            <div className={`${styles.gallery} ${isOpen ? styles.galleryOpen : ''}`}>
                <div className={styles.header}>
                    <h2 className={styles.galleryTitle}>Latest JWST Images</h2>
                    <p className={styles.gallerySubtitle}>
                        Captured by the James Webb Space Telescope
                    </p>
                </div>

                {loading ? (
                    <div className={styles.loading}>
                        <div className={styles.spinner} />
                        <span>Loading images...</span>
                    </div>
                ) : images.length === 0 ? (
                    <div className={styles.empty}>
                        <span>No images available</span>
                    </div>
                ) : (
                    <div className={styles.grid}>
                        {images.map((img, i) => (
                            <div
                                key={img.id || i}
                                className={styles.card}
                                onClick={() => openImage(img)}
                            >
                                <div className={styles.cardImage}>
                                    <img
                                        src={img.location || img.thumbnail}
                                        alt={img.details?.description || `JWST Image ${i + 1}`}
                                        loading="lazy"
                                        onError={(e) => {
                                            e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect fill="%230a0a2e" width="200" height="200"/><text fill="%2300E5FF" x="50%" y="50%" text-anchor="middle" dy=".3em" font-size="40">🔭</text></svg>';
                                        }}
                                    />
                                </div>
                                <div className={styles.cardInfo}>
                                    <span className={styles.cardName}>
                                        {img.details?.description?.slice(0, 60) || img.observation_id || `Image ${i + 1}`}
                                    </span>
                                    {img.program && (
                                        <span className={styles.cardProgram}>Program {img.program}</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Lightbox */}
            {selectedImage && (
                <div className={styles.lightbox} onClick={closeImage}>
                    <div className={styles.lightboxContent} onClick={(e) => e.stopPropagation()}>
                        <button className={styles.lightboxClose} onClick={closeImage}>✕</button>
                        <img
                            src={selectedImage.location || selectedImage.thumbnail}
                            alt={selectedImage.details?.description || 'JWST Image'}
                            className={styles.lightboxImage}
                        />
                        <div className={styles.lightboxInfo}>
                            <h3>{selectedImage.details?.description || selectedImage.observation_id || 'JWST Observation'}</h3>
                            {selectedImage.program && <p>Program: {selectedImage.program}</p>}
                            {selectedImage.details?.mission && <p>Mission: {selectedImage.details.mission}</p>}
                            {selectedImage.instruments && (
                                <p>Instruments: {selectedImage.instruments.map(i => i.instrument).join(', ')}</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
