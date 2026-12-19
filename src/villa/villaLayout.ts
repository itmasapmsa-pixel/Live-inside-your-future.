import type { FloorId, RoomDefinition } from '../types/smartHome';

/**
 * Shared architectural coordinate system (1 unit = 1 meter).
 * Villa core footprint: X in [-13, 13] (26m wide), Z in [-10, 10] (20m deep).
 * Approx 520m² per footprint -> ~5,597 sq ft total interior + terraces!
 * Ground floor Y = 0.0, First floor Y = 4.2, Second floor Y = 8.4, Roof Y = 12.6.
 */
export const FLOOR_HEIGHT = 4.2;

export const FLOOR_Y: Record<FloorId, number> = {
  ground: 0,
  first: FLOOR_HEIGHT,
  second: FLOOR_HEIGHT * 2,
};

export const VILLA_ROOMS: RoomDefinition[] = [
  // === GROUND FLOOR (y = 0) ===
  {
    id: 'grand_entrance',
    name: 'Grand Entrance',
    floorId: 'ground',
    areaSqFt: 320,
    bounds: [-3, 3, 5, 10],
    floorY: 0,
    ceilingHeight: 4.0,
    spawn: [0, 0, 8.2, 0],
    defaultTemp: 23,
    defaultHumidity: 48,
    category: 'living',
    description: 'Double-height foyer with travertine steps, sculptural console, and smart biometric lock.',
  },
  {
    id: 'living_room',
    name: 'Living Room',
    floorId: 'ground',
    areaSqFt: 680,
    bounds: [-12.5, -2.5, 0, 9.5],
    floorY: 0,
    ceilingHeight: 4.0,
    spawn: [-6.5, 0, 5.2, -0.5],
    defaultTemp: 22,
    defaultHumidity: 46,
    category: 'living',
    description: 'Main Calacatta marble lounge with fluted walnut wall, 75-inch display, and motorized sheer curtains.',
  },
  {
    id: 'dining_room',
    name: 'Dining Room',
    floorId: 'ground',
    areaSqFt: 380,
    bounds: [-12.5, -4, -9.5, 0],
    floorY: 0,
    ceilingHeight: 4.0,
    spawn: [-8.2, 0, -2.2, 0.2],
    defaultTemp: 22,
    defaultHumidity: 47,
    category: 'living',
    description: 'Eight-seat sculpted dining hall with linear brass chandelier overlooking the rear garden.',
  },
  {
    id: 'kitchen',
    name: 'Modern Kitchen',
    floorId: 'ground',
    areaSqFt: 410,
    bounds: [-4, 4, -9.5, -2],
    floorY: 0,
    ceilingHeight: 3.9,
    spawn: [0, 0, -3.5, 0],
    defaultTemp: 23,
    defaultHumidity: 50,
    category: 'utility',
    description: 'Modular walnut & quartz kitchen with waterfall island, smart fridge, induction cooktop, and cabinetry.',
  },
  {
    id: 'guest_bedroom',
    name: 'Guest Bedroom',
    floorId: 'ground',
    areaSqFt: 360,
    bounds: [4, 12.5, -9.5, -2.5],
    floorY: 0,
    ceilingHeight: 3.8,
    spawn: [7.8, 0, -4.0, -0.6],
    defaultTemp: 22.5,
    defaultHumidity: 48,
    category: 'bedroom',
    description: 'Private ground-floor suite with garden view window, platform bed, and bedside lighting.',
  },
  {
    id: 'guest_bathroom',
    name: 'Guest Bathroom',
    floorId: 'ground',
    areaSqFt: 160,
    bounds: [4, 8.5, -2.5, 2],
    floorY: 0,
    ceilingHeight: 3.6,
    spawn: [6.2, 0, 0.6, 0.4],
    defaultTemp: 24,
    defaultHumidity: 55,
    category: 'bath',
    description: 'Marble powder & shower room with interactive tap, rainfall shower simulation, and exhaust fan.',
  },
  {
    id: 'utility_room',
    name: 'Utility Room',
    floorId: 'ground',
    areaSqFt: 150,
    bounds: [8.5, 12.5, -2.5, 2],
    floorY: 0,
    ceilingHeight: 3.6,
    spawn: [10.4, 0, 0.5, 0],
    defaultTemp: 25,
    defaultHumidity: 52,
    category: 'utility',
    description: 'Smart home hub rack, solar inverter, battery wall, and water pump control station.',
  },
  {
    id: 'garage',
    name: 'Garage',
    floorId: 'ground',
    areaSqFt: 520,
    bounds: [4, 12.5, 2, 9.5],
    floorY: 0,
    ceilingHeight: 3.8,
    spawn: [8.2, 0, 7.2, 0],
    defaultTemp: 26,
    defaultHumidity: 50,
    category: 'utility',
    description: 'Two-bay architectural garage housing dual luxury EVs with motorized overhead glass door.',
  },
  {
    id: 'garden',
    name: 'Garden & Courtyard',
    floorId: 'ground',
    areaSqFt: 1850,
    bounds: [-24, 24, 10, 26],
    floorY: 0,
    ceilingHeight: 12,
    spawn: [0, 0, 21.5, 0],
    defaultTemp: 24,
    defaultHumidity: 56,
    category: 'outdoor',
    description: 'Landscaped perimeter estate with stone walkway, smart bollard lighting, olive trees, and perimeter gate.',
  },
  {
    id: 'swimming_pool',
    name: 'Pool & Outdoor Lounge',
    floorId: 'ground',
    areaSqFt: 980,
    bounds: [-17, -3.5, 11.5, 22],
    floorY: 0,
    ceilingHeight: 12,
    spawn: [-9.5, 0, 12.8, Math.PI],
    defaultTemp: 25,
    defaultHumidity: 60,
    category: 'outdoor',
    description: 'Infinity swimming pool with underwater RGB LEDs, sun loungers, teak deck, and pergola firepit.',
  },

  // === FIRST FLOOR (y = 4.2) ===
  {
    id: 'family_lounge',
    name: 'Family Lounge',
    floorId: 'first',
    areaSqFt: 480,
    bounds: [-3.5, 4, -2, 8.5],
    floorY: FLOOR_HEIGHT,
    ceilingHeight: 3.9,
    spawn: [0.2, FLOOR_HEIGHT, 4.8, 0],
    defaultTemp: 22.5,
    defaultHumidity: 47,
    category: 'living',
    description: 'Upper gallery lounge framing the central glass atrium and floating walnut staircase.',
  },
  {
    id: 'master_bedroom',
    name: 'Master Bedroom',
    floorId: 'first',
    areaSqFt: 590,
    bounds: [-12.5, -3.5, 0.5, 9.5],
    floorY: FLOOR_HEIGHT,
    ceilingHeight: 3.9,
    spawn: [-7.8, FLOOR_HEIGHT, 5.2, -0.5],
    defaultTemp: 21.5,
    defaultHumidity: 45,
    category: 'bedroom',
    description: 'Flagship corner suite with panoramic glass, motorized linen curtains, headboard cove lighting, and private terrace.',
  },
  {
    id: 'dressing_area',
    name: 'Dressing Area',
    floorId: 'first',
    areaSqFt: 240,
    bounds: [-12.5, -7.5, -4.5, 0.5],
    floorY: FLOOR_HEIGHT,
    ceilingHeight: 3.8,
    spawn: [-10, FLOOR_HEIGHT, -2, 0.3],
    defaultTemp: 22,
    defaultHumidity: 46,
    category: 'utility',
    description: 'Walk-in walnut wardrobe gallery with recessed showcase lighting and climate control.',
  },
  {
    id: 'master_bathroom',
    name: 'Master Bathroom',
    floorId: 'first',
    areaSqFt: 280,
    bounds: [-7.5, -3.5, -9.5, 0.5],
    floorY: FLOOR_HEIGHT,
    ceilingHeight: 3.8,
    spawn: [-5.4, FLOOR_HEIGHT, -4.2, 0],
    defaultTemp: 24,
    defaultHumidity: 54,
    category: 'bath',
    description: 'Spa bathroom with freestanding soaking tub, backlit twin vanity, glass rain shower, and smart geyser link.',
  },
  {
    id: 'bedroom_2',
    name: 'Bedroom 2',
    floorId: 'first',
    areaSqFt: 390,
    bounds: [4, 12.5, 1, 9.5],
    floorY: FLOOR_HEIGHT,
    ceilingHeight: 3.8,
    spawn: [8.0, FLOOR_HEIGHT, 4.8, 0.5],
    defaultTemp: 22,
    defaultHumidity: 47,
    category: 'bedroom',
    description: 'South-east suite with warm oak flooring, cantilevered desk, and smart climate zone.',
  },
  {
    id: 'bedroom_3',
    name: 'Bedroom 3',
    floorId: 'first',
    areaSqFt: 380,
    bounds: [4, 12.5, -9.5, -1],
    floorY: FLOOR_HEIGHT,
    ceilingHeight: 3.8,
    spawn: [8.0, FLOOR_HEIGHT, -4.5, -0.4],
    defaultTemp: 22,
    defaultHumidity: 47,
    category: 'bedroom',
    description: 'Quiet garden-facing bedroom with custom lighting scene presets and motorized blinds.',
  },
  {
    id: 'balcony',
    name: 'Balcony Terrace',
    floorId: 'first',
    areaSqFt: 340,
    bounds: [-12.5, 4, 9.5, 13.0],
    floorY: FLOOR_HEIGHT,
    ceilingHeight: 3.8,
    spawn: [-4, FLOOR_HEIGHT, 11.2, Math.PI],
    defaultTemp: 23,
    defaultHumidity: 52,
    category: 'outdoor',
    description: 'Cantilevered frameless-glass balcony overlooking the infinity pool and front lawn.',
  },

  // === SECOND FLOOR (y = 8.4) ===
  {
    id: 'bedroom_4',
    name: 'Bedroom 4',
    floorId: 'second',
    areaSqFt: 370,
    bounds: [-12.5, -4, -9.5, -0.5],
    floorY: FLOOR_HEIGHT * 2,
    ceilingHeight: 3.7,
    spawn: [-8.2, FLOOR_HEIGHT * 2, -4.2, 0.3],
    defaultTemp: 22,
    defaultHumidity: 46,
    category: 'bedroom',
    description: 'Upper west bedroom suite with skylight ambiance and smart curtains.',
  },
  {
    id: 'bedroom_5',
    name: 'Bedroom 5',
    floorId: 'second',
    areaSqFt: 370,
    bounds: [4, 12.5, -9.5, -0.5],
    floorY: FLOOR_HEIGHT * 2,
    ceilingHeight: 3.7,
    spawn: [8.0, FLOOR_HEIGHT * 2, -4.2, -0.3],
    defaultTemp: 22,
    defaultHumidity: 46,
    category: 'bedroom',
    description: 'Upper east bedroom overlooking the rear tree grove with quiet airflow mode.',
  },
  {
    id: 'study_room',
    name: 'Study Room',
    floorId: 'second',
    areaSqFt: 310,
    bounds: [-4, 4, -9.5, -1.5],
    floorY: FLOOR_HEIGHT * 2,
    ceilingHeight: 3.7,
    spawn: [0, FLOOR_HEIGHT * 2, -4.8, 0],
    defaultTemp: 21.5,
    defaultHumidity: 44,
    category: 'utility',
    description: 'Executive architectural studio with panoramic window desk, dual displays, and task lighting.',
  },
  {
    id: 'home_theatre',
    name: 'Home Theatre',
    floorId: 'second',
    areaSqFt: 450,
    bounds: [-12.5, -3.5, 0.5, 9.5],
    floorY: FLOOR_HEIGHT * 2,
    ceilingHeight: 3.7,
    spawn: [-8.0, FLOOR_HEIGHT * 2, 4.2, 0],
    defaultTemp: 21,
    defaultHumidity: 45,
    category: 'entertainment',
    description: 'Acoustic-paneled cinema suite with tiered lounge recliners and giant projection wall.',
  },
  {
    id: 'entertainment_room',
    name: 'Entertainment Room',
    floorId: 'second',
    areaSqFt: 430,
    bounds: [4, 12.5, 0.5, 9.5],
    floorY: FLOOR_HEIGHT * 2,
    ceilingHeight: 3.7,
    spawn: [7.8, FLOOR_HEIGHT * 2, 4.5, -0.4],
    defaultTemp: 22.5,
    defaultHumidity: 47,
    category: 'entertainment',
    description: 'Indoor recreation lounge with designer billiards table, ambient RGB cove lighting, and bar counter.',
  },
  {
    id: 'rooftop_terrace',
    name: 'Rooftop Terrace',
    floorId: 'second',
    areaSqFt: 720,
    bounds: [-12.5, 12.5, 9.5, 14.2],
    floorY: FLOOR_HEIGHT * 2,
    ceilingHeight: 10,
    spawn: [0, FLOOR_HEIGHT * 2, 11.4, Math.PI],
    defaultTemp: 22,
    defaultHumidity: 50,
    category: 'outdoor',
    description: 'Elevated sky terrace with teak decking, sunken firepit lounge, solar canopy, and 360° horizon view.',
  },
];

export const TOTAL_VILLA_SQFT = VILLA_ROOMS.reduce((acc, r) => acc + r.areaSqFt, 0);

/**
 * Staircase ramp zones for smooth walking across floors.
 * Ground -> First: X in [-2.8, -0.8], Z in [1.0, 7.2] (going north = up)
 * First -> Second: X in [1.0, 3.0], Z in [1.0, 7.2] (going north = up)
 */
export interface StairRamp {
  xMin: number;
  xMax: number;
  zStart: number; // bottom of stairs
  zEnd: number;   // top of stairs
  yStart: number;
  yEnd: number;
}

export const STAIR_RAMPS: StairRamp[] = [
  { xMin: -2.6, xMax: -0.6, zStart: 4.5, zEnd: -1.6, yStart: 0, yEnd: FLOOR_HEIGHT },
  { xMin: 0.8, xMax: 2.8, zStart: 4.5, zEnd: -1.6, yStart: FLOOR_HEIGHT, yEnd: FLOOR_HEIGHT * 2 },
];

export function detectRoomAt(x: number, y: number, z: number): RoomDefinition {
  const floorId: FloorId = y >= FLOOR_HEIGHT * 1.65 ? 'second' : y >= FLOOR_HEIGHT * 0.65 ? 'first' : 'ground';
  const candidates = VILLA_ROOMS.filter((r) => r.floorId === floorId);

  for (const room of candidates) {
    const [xMin, xMax, zMin, zMax] = room.bounds;
    if (x >= xMin && x <= xMax && z >= zMin && z <= zMax) {
      return room;
    }
  }
  if (floorId === 'ground' && z > 9.5) return VILLA_ROOMS.find((r) => r.id === 'garden')!;
  if (floorId === 'first') return VILLA_ROOMS.find((r) => r.id === 'family_lounge')!;
  if (floorId === 'second') return VILLA_ROOMS.find((r) => r.id === 'rooftop_terrace')!;
  return VILLA_ROOMS[0];
}
