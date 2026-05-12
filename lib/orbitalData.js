// JWST launched on December 25, 2021 at 12:20 UTC
const LAUNCH_DATE = new Date('2021-12-25T12:20:00Z');

// L2 arrival: January 24, 2022
const L2_ARRIVAL = new Date('2022-01-24T00:00:00Z');

// Orbital constants
const L2_DISTANCE_KM = 1_500_000; // ~1.5 million km from Earth
const SUN_EARTH_DISTANCE_KM = 149_597_870; // ~1 AU
const JWST_SUN_DISTANCE_KM = SUN_EARTH_DISTANCE_KM + L2_DISTANCE_KM;
const HALO_ORBIT_PERIOD_DAYS = 180; // ~6 months halo orbit period
const HALO_ORBIT_AMPLITUDE_KM = 250_000; // ~250,000 km amplitude
const ORBITAL_SPEED_KMS = 30.0; // ~30 km/s (follows Earth around Sun)

// Telescope specs
export const JWST_SPECS = {
    name: 'James Webb Space Telescope',
    launch_date: '2021-12-25',
    launch_vehicle: 'Ariane 5 ECA',
    mass_kg: 6500,
    mirror_diameter_m: 6.5,
    mirror_segments: 18,
    mirror_material: 'Gold-plated Beryllium',
    sunshield_size: '21.2m × 14.2m',
    sunshield_layers: 5,
    sunshield_material: 'Kapton',
    wavelength_range: '0.6 – 28.5 μm',
    orbit: 'Sun-Earth L2 Halo Orbit',
    cold_side_temp: -233, // °C
    hot_side_temp: 85, // °C
    design_lifetime_years: 10,
    instruments: [
        { name: 'NIRCam', desc: 'Near-Infrared Camera', range: '0.6–5 μm' },
        { name: 'NIRSpec', desc: 'Near-Infrared Spectrograph', range: '0.6–5.3 μm' },
        { name: 'MIRI', desc: 'Mid-Infrared Instrument', range: '5–28.5 μm' },
        { name: 'FGS/NIRISS', desc: 'Fine Guidance Sensor / Near-Infrared Imager', range: '0.8–5 μm' },
    ],
};

export function getJWSTData() {
    const now = new Date();
    const missionElapsedMs = now - LAUNCH_DATE;
    const missionElapsedDays = missionElapsedMs / (1000 * 60 * 60 * 24);
    const missionElapsedYears = missionElapsedDays / 365.25;

    const l2ElapsedMs = now - L2_ARRIVAL;
    const l2ElapsedDays = l2ElapsedMs / (1000 * 60 * 60 * 24);

    // Halo orbit phase (oscillates around L2)
    const haloPhase = (2 * Math.PI * l2ElapsedDays) / HALO_ORBIT_PERIOD_DAYS;
    const haloOffsetKm = HALO_ORBIT_AMPLITUDE_KM * Math.sin(haloPhase);

    // Current distance from Earth (L2 + halo oscillation)
    const distanceFromEarthKm = L2_DISTANCE_KM + haloOffsetKm * 0.1;
    const distanceFromSunKm = SUN_EARTH_DISTANCE_KM + distanceFromEarthKm;

    // Format mission elapsed time
    const years = Math.floor(missionElapsedYears);
    const remainingDays = Math.floor(missionElapsedDays - years * 365.25);
    const hours = Math.floor((missionElapsedMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((missionElapsedMs % (1000 * 60 * 60)) / (1000 * 60));

    return {
        distanceFromEarthKm: Math.round(distanceFromEarthKm),
        distanceFromEarthMiles: Math.round(distanceFromEarthKm * 0.621371),
        distanceFromSunKm: Math.round(distanceFromSunKm),
        distanceFromSunAU: (distanceFromSunKm / 149_597_870).toFixed(4),
        orbitalSpeedKms: ORBITAL_SPEED_KMS,
        orbitalSpeedMph: Math.round(ORBITAL_SPEED_KMS * 2236.94),
        missionElapsed: { years, days: remainingDays, hours, minutes },
        missionElapsedFormatted: `${years}y ${remainingDays}d ${hours}h ${minutes}m`,
        haloOrbitPhase: haloPhase,
        haloOrbitPeriodDays: HALO_ORBIT_PERIOD_DAYS,
        coldSideTemp: JWST_SPECS.cold_side_temp,
        hotSideTemp: JWST_SPECS.hot_side_temp,
        status: 'Operational',
        launchDate: LAUNCH_DATE.toISOString(),
        l2ArrivalDate: L2_ARRIVAL.toISOString(),
    };
}

// Get normalized position for 3D scene
export function getJWSTScenePosition(time) {
    const elapsed = (time - L2_ARRIVAL.getTime()) / (1000 * 60 * 60 * 24);
    const haloPhase = (2 * Math.PI * elapsed) / HALO_ORBIT_PERIOD_DAYS;

    // Halo orbit in scene coordinates (scaled)
    const x = Math.cos(haloPhase) * 0.3;
    const y = Math.sin(haloPhase) * 0.15;
    const z = Math.sin(haloPhase * 0.5) * 0.1;

    return { x, y, z, phase: haloPhase };
}
