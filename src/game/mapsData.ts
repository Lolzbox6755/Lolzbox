import type { MapDefinition, MapId } from './types';

export const MAPS: MapDefinition[] = [
  {
    id: 'range',
    name: 'Firing Range',
    location: 'Facility Sector 01',
    description: 'Dedicated tactical shooting lanes with 10m–50m steel reactive plates, paper silhouettes, moving targets, and ballistic test dummies.',
    previewImage: './src/assets/images/map_firing_range_1798597902105.jpg',
    dummyCount: 7,
    surfaceType: 'concrete',
    lightingLabel: 'Golden Hour',
    sizeLabel: 'Medium',
  },
  {
    id: 'mall',
    name: 'Grand Mall',
    location: 'Westgate Atrium',
    description: 'Skylit shopping atrium with checkered tile floor, central stone fountain, storefront wings, benches, potted palms, and upper balcony.',
    previewImage: './src/assets/images/map_grand_mall_1798597901244.jpg',
    dummyCount: 12,
    surfaceType: 'tile',
    lightingLabel: 'Sunlit Skylight',
    sizeLabel: 'Large',
  },
  {
    id: 'grocery',
    name: 'FreshMart Grocery',
    location: 'Aisle Block 04',
    description: 'Fluorescent supermarket with stocked low-poly shelves, checkout counters, glass freezer wall, produce islands, and shopping carts.',
    previewImage: './src/assets/images/map_grocery_store_1798597901952.jpg',
    dummyCount: 12,
    surfaceType: 'linoleum',
    lightingLabel: 'Cool Fluorescent',
    sizeLabel: 'Medium',
  },
  {
    id: 'warehouse',
    name: 'Cargo Warehouse',
    location: 'Pier 9 Depot',
    description: 'Tall industrial depot with skylights, steel rafters, stacked shipping containers, wooden pallets, forklift, and hanging sodium lamps.',
    previewImage: './src/assets/images/map_cargo_warehouse_1798597902260.jpg',
    dummyCount: 10,
    surfaceType: 'concrete',
    lightingLabel: 'Warm Sodium',
    sizeLabel: 'Large',
  },
  {
    id: 'rooftop',
    name: 'Urban Rooftop',
    location: 'Tower 42 Deck',
    description: 'Sunset high-rise roof with concrete parapets, HVAC units, water tower, skylight frame, and sprawling low-poly skyline horizon.',
    previewImage: './src/assets/images/map_urban_rooftop_1798597902051.jpg',
    dummyCount: 9,
    surfaceType: 'concrete',
    lightingLabel: 'Sunset Amber',
    sizeLabel: 'Medium',
  },
  {
    id: 'subway',
    name: 'Subway Station',
    location: 'Line 3 Platform',
    description: 'Vaulted underground transit platform with yellow tactile safety strip, steel columns, turnstiles, benches, and parked subway car.',
    previewImage: './src/assets/images/map_subway_station_1798597901434.jpg',
    dummyCount: 11,
    surfaceType: 'tile',
    lightingLabel: 'Moody Vaulted',
    sizeLabel: 'Large',
  },
];

export const MAP_LOOKUP: Record<MapId, MapDefinition> = MAPS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<MapId, MapDefinition>
);
