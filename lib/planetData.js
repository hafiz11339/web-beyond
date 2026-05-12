// Factual data about each planet — used by both the 3D scene and the detail modal.
// Keyed by the same name used in components/SolarSystem.jsx so the two stay in sync.

export const PLANET_INFO = {
    Mercury: {
        name: 'Mercury',
        emoji: '☿',
        type: 'Terrestrial',
        description:
            'The smallest planet and closest to the Sun. A cratered rocky world with no atmosphere to speak of, swinging between scorching heat and deep cold.',
        moonCount: 0,
        notableMoons: [],
        diameterKm: 4_879,
        distanceFromSun: '0.39 AU',
        dayLength: '176 Earth days',
        yearLength: '88 Earth days',
    },
    Venus: {
        name: 'Venus',
        emoji: '♀',
        type: 'Terrestrial',
        description:
            "The hottest planet — a runaway greenhouse beneath thick CO₂ clouds. Earth's sister in size, but a furnace at the surface.",
        moonCount: 0,
        notableMoons: [],
        diameterKm: 12_104,
        distanceFromSun: '0.72 AU',
        dayLength: '243 Earth days (retrograde)',
        yearLength: '225 Earth days',
    },
    Earth: {
        name: 'Earth',
        emoji: '🌍',
        type: 'Terrestrial',
        description:
            'Our home — the only world known to host life. A blue marble of oceans, atmosphere and a single large natural satellite that stabilizes its axial tilt.',
        moonCount: 1,
        notableMoons: ['Moon'],
        diameterKm: 12_742,
        distanceFromSun: '1.00 AU',
        dayLength: '24 hours',
        yearLength: '365.25 days',
    },
    Mars: {
        name: 'Mars',
        emoji: '♂',
        type: 'Terrestrial',
        description:
            'The Red Planet, rusted by iron oxide. Home to Olympus Mons (the tallest volcano in the solar system) and a long, complex water history.',
        moonCount: 2,
        notableMoons: ['Phobos', 'Deimos'],
        diameterKm: 6_779,
        distanceFromSun: '1.52 AU',
        dayLength: '24h 37m',
        yearLength: '687 Earth days',
    },
    Jupiter: {
        name: 'Jupiter',
        emoji: '♃',
        type: 'Gas Giant',
        description:
            'The largest planet — a banded hydrogen giant with a centuries-old storm (the Great Red Spot) and a faint, dusty ring system.',
        moonCount: 95,
        notableMoons: ['Io', 'Europa', 'Ganymede', 'Callisto'],
        diameterKm: 139_820,
        distanceFromSun: '5.20 AU',
        dayLength: '9h 56m',
        yearLength: '11.86 Earth years',
    },
    Saturn: {
        name: 'Saturn',
        emoji: '♄',
        type: 'Gas Giant',
        description:
            'Famous for its spectacular ring system of ice and rock. The least dense planet — it would float in a (very large) bathtub.',
        moonCount: 146,
        notableMoons: ['Titan', 'Enceladus', 'Mimas', 'Rhea', 'Iapetus'],
        diameterKm: 116_460,
        distanceFromSun: '9.54 AU',
        dayLength: '10h 42m',
        yearLength: '29.46 Earth years',
    },
    Uranus: {
        name: 'Uranus',
        emoji: '♅',
        type: 'Ice Giant',
        description:
            'Tipped on its side at a 98° axial tilt, so it effectively rolls around the Sun. Methane in its atmosphere gives it a pale cyan hue.',
        moonCount: 28,
        notableMoons: ['Titania', 'Oberon', 'Miranda', 'Ariel', 'Umbriel'],
        diameterKm: 50_724,
        distanceFromSun: '19.20 AU',
        dayLength: '17h 14m',
        yearLength: '84 Earth years',
    },
    Neptune: {
        name: 'Neptune',
        emoji: '♆',
        type: 'Ice Giant',
        description:
            'The windiest planet, with supersonic storms in a deep-blue methane atmosphere. Discovered by mathematical prediction before being seen.',
        moonCount: 16,
        notableMoons: ['Triton', 'Nereid', 'Naiad'],
        diameterKm: 49_244,
        distanceFromSun: '30.06 AU',
        dayLength: '16h 6m',
        yearLength: '164.8 Earth years',
    },
};
