export type CityId =
  | 'muscat'
  | 'salalah'
  | 'sohar'
  | 'nizwa'
  | 'sur'
  | 'buraimi'
  | 'khasab';

export type ShipmentStatus =
  | 'In Transit'
  | 'Out for Delivery'
  | 'Sorting'
  | 'Delivered';

export type NetworkCity = {
  id: CityId;
  labelDx: number;
  labelDy: number;
  lat: number;
  lng: number;
  markerSize: number;
  name: string;
  prominence: 'primary' | 'secondary' | 'support';
  subtitle: string;
};

export type LogisticsRoute = {
  colorMode: 'primary' | 'secondary';
  curve: number;
  duration: number;
  from: CityId;
  id: string;
  keywords: string[];
  label: string;
  to: CityId;
};

export type MockShipment = {
  currentCheckpoint: string;
  eta: string;
  id: string;
  laneNote: string;
  progress: number;
  routeId: LogisticsRoute['id'];
  status: ShipmentStatus;
  trackingNumber: string;
};

export const CITY_DATA: NetworkCity[] = [
  {
    id: 'muscat',
    labelDx: 20,
    labelDy: -26,
    lat: 23.588,
    lng: 58.3829,
    markerSize: 17,
    name: 'Muscat',
    prominence: 'primary',
    subtitle: 'Primary Dispatch Control',
  },
  {
    id: 'salalah',
    labelDx: 12,
    labelDy: -18,
    lat: 17.0151,
    lng: 54.0924,
    markerSize: 10,
    name: 'Salalah',
    prominence: 'secondary',
    subtitle: 'Southern Corridor',
  },
  {
    id: 'sohar',
    labelDx: -12,
    labelDy: -18,
    lat: 24.342,
    lng: 56.7289,
    markerSize: 10,
    name: 'Sohar',
    prominence: 'secondary',
    subtitle: 'Northern Corridor',
  },
  {
    id: 'nizwa',
    labelDx: -8,
    labelDy: -18,
    lat: 22.9333,
    lng: 57.5333,
    markerSize: 10,
    name: 'Nizwa',
    prominence: 'secondary',
    subtitle: 'Interior Route',
  },
  {
    id: 'sur',
    labelDx: 14,
    labelDy: -18,
    lat: 22.5667,
    lng: 59.5289,
    markerSize: 10,
    name: 'Sur',
    prominence: 'secondary',
    subtitle: 'Eastern Coast',
  },
  {
    id: 'buraimi',
    labelDx: 10,
    labelDy: 24,
    lat: 24.25,
    lng: 55.7833,
    markerSize: 8,
    name: 'Buraimi',
    prominence: 'support',
    subtitle: 'Western Support',
  },
  {
    id: 'khasab',
    labelDx: -4,
    labelDy: -18,
    lat: 26.1797,
    lng: 56.2428,
    markerSize: 8,
    name: 'Khasab',
    prominence: 'support',
    subtitle: 'Musandam Link',
  },
];

export const ROUTES: LogisticsRoute[] = [
  {
    colorMode: 'primary',
    curve: -94,
    duration: 4.8,
    from: 'muscat',
    id: 'muscat-salalah',
    keywords: ['salalah', 'southern', 'dhofar'],
    label: 'Southern Corridor',
    to: 'salalah',
  },
  {
    colorMode: 'secondary',
    curve: -42,
    duration: 3.5,
    from: 'muscat',
    id: 'muscat-sohar',
    keywords: ['sohar', 'north', 'northern'],
    label: 'Northern Corridor',
    to: 'sohar',
  },
  {
    colorMode: 'secondary',
    curve: -24,
    duration: 3.2,
    from: 'muscat',
    id: 'muscat-nizwa',
    keywords: ['nizwa', 'interior', 'dakhiliyah'],
    label: 'Interior Route',
    to: 'nizwa',
  },
  {
    colorMode: 'secondary',
    curve: 34,
    duration: 3.4,
    from: 'muscat',
    id: 'muscat-sur',
    keywords: ['sur', 'east', 'eastern', 'sharqiyah'],
    label: 'Eastern Coast',
    to: 'sur',
  },
  {
    colorMode: 'primary',
    curve: -78,
    duration: 4.4,
    from: 'muscat',
    id: 'muscat-khasab',
    keywords: ['khasab', 'musandam'],
    label: 'Musandam Link',
    to: 'khasab',
  },
];

export const MOCK_SHIPMENTS: MockShipment[] = [
  {
    currentCheckpoint: 'Nizwa transfer hub',
    eta: 'Today, 6:45 PM',
    id: 'shp-salalah-01',
    laneNote: 'Priority domestic lane from Muscat to Dhofar.',
    progress: 0.56,
    routeId: 'muscat-salalah',
    status: 'In Transit',
    trackingNumber: 'PX-OM-48291',
  },
  {
    currentCheckpoint: 'Sohar north corridor handoff',
    eta: 'Today, 3:10 PM',
    id: 'shp-sohar-02',
    laneNote: 'Industrial corridor shipment approaching final dispatch.',
    progress: 0.81,
    routeId: 'muscat-sohar',
    status: 'Out for Delivery',
    trackingNumber: 'PX-OM-31842',
  },
  {
    currentCheckpoint: 'Interior sorting in Muscat',
    eta: 'Tomorrow, 10:20 AM',
    id: 'shp-nizwa-03',
    laneNote: 'Interior route parcel awaiting onward movement to Nizwa.',
    progress: 0.24,
    routeId: 'muscat-nizwa',
    status: 'Sorting',
    trackingNumber: 'PX-OM-55108',
  },
  {
    currentCheckpoint: 'Sur east coast lane',
    eta: 'Today, 8:05 PM',
    id: 'shp-sur-04',
    laneNote: 'Coastal domestic shipment moving steadily east.',
    progress: 0.67,
    routeId: 'muscat-sur',
    status: 'In Transit',
    trackingNumber: 'PX-OM-44076',
  },
  {
    currentCheckpoint: 'Musandam dispatch completed',
    eta: 'Delivered at 11:18 AM',
    id: 'shp-khasab-05',
    laneNote: 'Cross-peninsula domestic link successfully completed.',
    progress: 1,
    routeId: 'muscat-khasab',
    status: 'Delivered',
    trackingNumber: 'PX-OM-60214',
  },
];

export const ROUTE_LOOKUP = ROUTES.reduce<Record<string, LogisticsRoute>>((result, route) => {
  result[route.id] = route;
  return result;
}, {});

export const CITY_LOOKUP = CITY_DATA.reduce<Record<CityId, NetworkCity>>((result, city) => {
  result[city.id] = city;
  return result;
}, {} as Record<CityId, NetworkCity>);
