# Webb & Beyond

An interactive 3D web app that puts you at the James Webb Space Telescope's L2 halo orbit, lets you explore the whole solar system at a click, and lets you feed planets to a supermassive black hole for fun.

Built with Next.js 16, React 19, and react-three-fiber.

---

## Features

### Main scene — JWST tracker at L2
- Realistic 3D model of the James Webb Space Telescope orbiting the Sun-Earth L2 point.
- Live mission HUD: distance from Earth, orbital speed, mission elapsed time, cold/hot side temperatures, halo orbit period — all computed from real orbital parameters.
- Image gallery pulling the latest JWST captures from `jwstapi.com`.

### Solar system
- All eight planets orbiting the Sun on the ecliptic, with procedural canvas textures (gas-giant bands, terrestrial cratering, Saturn's pale ring tones).
- **Saturn**, **Uranus**, and **Neptune** ring systems with correct axial tilt (Uranus is sideways at 98°).
- **Earth's Moon** + Jupiter's four **Galilean moons** (Io, Europa, Ganymede, Callisto), all on independent orbits.
- Click any planet → camera flies in with smooth lerping, opens a modal with description, type, distance from Sun, diameter, day/year length, and notable moons.
- Always-visible planet labels that brighten on hover.

### Live telescope feed
- Click the JWST itself to open a full-screen viewfinder: latest image with corner brackets, crosshair, side reticles, scanline overlay, live UTC clock, instrument name, signal bars, and a telemetry strip with distance, velocity, cold/hot side temps, and mission T+.

### Sagittarius A* — black hole simulator
- Separate route (`/blackhole`) with its own scene: event horizon, photon ring, two-layer accretion disk with procedural temperature gradient and Doppler-boosted streaks, purple/blue gravitational halo.
- Drop **planets**, **stars**, or **asteroids** into the black hole. Newtonian gravity (`a = G/r²`) with sub-orbital initial velocity + inward bias guarantees capture; accretion-disk drag inside the spaghetti zone strips remaining angular momentum.
- Objects spaghettify (stretch along the radial direction), heat up (emissive intensity ramps with proximity), trail-render through drei `Trail`, and produce a three-layer shockwave on consumption. The accretion disk visibly speeds up and brightens with each kill.

### Audio
- Optional procedural ambient drone (Web Audio API; no audio assets) — different timbre per route.
- Per-planet signature sounds: ringing harmonics for Saturn, harmonic chorus for Earth, pitch-bending ethereal sweeps for Uranus, etc.
- Five-phase singularity sound for black-hole consumption: impact crack + triple pitch plunge + crash noise + boom + gravitational sub-wake.
- Toggleable from the top-right corner; preference persists in `localStorage`.

### Visual effects
- HDR bloom postprocessing (`@react-three/postprocessing`) applied to both scenes — picks up the Sun's glow shells, JWST mirror hexagons, accretion disk, and consumption flashes.

---

## Tech stack

- **Next.js 16.2** (App Router, Turbopack)
- **React 19.2**
- **react-three-fiber 9.6** + **drei 10.7** + **three 0.184**
- **@react-three/postprocessing 3.0** for bloom
- **Web Audio API** — all sounds synthesised at runtime
- **CSS Modules** for component styling

No external runtime services besides `jwstapi.com` for the image gallery.

---

## Getting started

```bash
npm install
cp .env.example .env.local       # then put your jwstapi.com key in .env.local
npm run dev
```

Open <http://localhost:3000> for the JWST tracker, or <http://localhost:3000/blackhole> for the singularity simulator.

### Environment variables

| Name | Required | Purpose |
|---|---|---|
| `JWST_API_KEY` | yes | Server-side key for [jwstapi.com](https://jwstapi.com) — used by `app/api/jwst-images/route.js` to fetch the latest JWST images. Free to obtain. |

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint over the project |

---

## Project structure

```
app/
  page.js                       # JWST tracker (main route)
  blackhole/page.js             # Sagittarius A* simulator
  api/jwst-images/route.js      # Server route that calls jwstapi.com
  layout.js, globals.css        # Root layout + global styling

components/
  Scene.jsx                     # Main r3f Canvas (JWST scene)
  SolarSystem.jsx               # Planets, rings, moons, orbits
  Earth.jsx, Sun.jsx, JWST.jsx  # Body-specific 3D components
  OrbitPath.jsx                 # JWST halo orbit visualisation
  CameraController.jsx          # Smooth fly-to / follow logic
  HUD.jsx                       # Live position/orbital data panel
  ImageGallery.jsx              # JWST image side panel
  TelescopeDetail.jsx           # Full-screen "live feed" viewfinder
  PlanetDetail.jsx              # Per-planet info modal
  BlackHoleScene.jsx            # BH 3D scene + falling-object physics
  BlackHole.jsx                 # Event horizon + accretion disk
  BlackHoleControls.jsx         # Drop buttons + stats panel
  SoundToggle.jsx               # Audio enable/disable pill

lib/
  audio.js                      # Procedural Web Audio engine
  orbitalData.js                # JWST orbital parameters + getJWSTData()
  planetData.js                 # Per-planet facts (description, moons, etc.)
```

---

## Notes

- The JWST 3D model is a stylised approximation, not a CAD-accurate model.
- Planet orbital distances are compressed (1 AU = 50 scene units) so all eight planets fit on screen at once. Real distances would put Neptune at ~1500 units.
- Earth is rendered at the scene origin so the JWST tracker stays centred; all other planets orbit the Sun normally.
- Each planet's procedural canvas texture is generated client-side on mount — no texture files shipped.

---

## Credits

- JWST images via [jwstapi.com](https://jwstapi.com)
- JWST mission data — public NASA/ESA/CSA information
- Inter font via Google Fonts

---

## License

This project is for educational and personal use.
