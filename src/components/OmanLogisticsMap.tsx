import React, { useEffect, useRef, useState } from 'react';
import { Minus, Move, Plus, RotateCcw } from 'lucide-react';
import omanGovernorates from '../data/omanGovernorates';
import {
  CITY_DATA,
  CITY_LOOKUP,
  type CityId,
  type LogisticsRoute,
  type MockShipment,
  ROUTES,
} from '../data/logisticsNetwork';

const VIEWBOX_WIDTH = 1240;
const VIEWBOX_HEIGHT = 860;
const MAP_PADDING = 86;
const MAP_CENTER = {
  x: VIEWBOX_WIDTH / 2,
  y: VIEWBOX_HEIGHT / 2,
};
const MIN_ZOOM = 1;
const MAX_ZOOM = 2.35;

type ProjectedPoint = {
  x: number;
  y: number;
};

type Pan = {
  x: number;
  y: number;
};

type MapPolygon = readonly (readonly [number, number])[];
type MapMultiPolygon = readonly MapPolygon[];

type RouteGeometry = {
  control: ProjectedPoint;
  end: ProjectedPoint;
  labelPoint: ProjectedPoint;
  path: string;
  start: ProjectedPoint;
};

type OmanLogisticsMapProps = {
  highlightedRouteId: string | null;
  trackedShipment?: MockShipment | null;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function visitCoordinates(
  coordinates: readonly unknown[],
  callback: (point: readonly [number, number]) => void,
) {
  if (typeof coordinates[0] === 'number') {
    callback(coordinates as readonly [number, number]);
    return;
  }

  coordinates.forEach((entry) => visitCoordinates(entry as readonly unknown[], callback));
}

let minLng = Number.POSITIVE_INFINITY;
let maxLng = Number.NEGATIVE_INFINITY;
let minLat = Number.POSITIVE_INFINITY;
let maxLat = Number.NEGATIVE_INFINITY;

omanGovernorates.features.forEach((feature) => {
  visitCoordinates(feature.geometry.coordinates as readonly unknown[], (point) => {
    minLng = Math.min(minLng, point[0]);
    maxLng = Math.max(maxLng, point[0]);
    minLat = Math.min(minLat, point[1]);
    maxLat = Math.max(maxLat, point[1]);
  });
});

CITY_DATA.forEach((city) => {
  minLng = Math.min(minLng, city.lng);
  maxLng = Math.max(maxLng, city.lng);
  minLat = Math.min(minLat, city.lat);
  maxLat = Math.max(maxLat, city.lat);
});

const baseScale = Math.min(
  (VIEWBOX_WIDTH - MAP_PADDING * 2) / (maxLng - minLng),
  (VIEWBOX_HEIGHT - MAP_PADDING * 2) / (maxLat - minLat),
);
const baseOffsetX = (VIEWBOX_WIDTH - (maxLng - minLng) * baseScale) / 2;
const baseOffsetY = (VIEWBOX_HEIGHT - (maxLat - minLat) * baseScale) / 2;

function project(lng: number, lat: number): ProjectedPoint {
  return {
    x: baseOffsetX + (lng - minLng) * baseScale,
    y: VIEWBOX_HEIGHT - baseOffsetY - (lat - minLat) * baseScale,
  };
}

function ringToPath(ring: MapPolygon) {
  return ring.reduce((path, point, index) => {
    const projected = project(point[0], point[1]);
    return `${path}${index === 0 ? 'M' : 'L'}${projected.x.toFixed(2)} ${projected.y.toFixed(2)} `;
  }, '');
}

function polygonToPath(polygon: MapMultiPolygon) {
  return polygon.map((ring) => `${ringToPath(ring)}Z`).join(' ');
}

const GOVERNORATE_PATHS = omanGovernorates.features.flatMap((feature, featureIndex) => {
  const polygons = feature.geometry.coordinates as unknown as readonly MapMultiPolygon[];
  return polygons.map((polygon, polygonIndex) => ({
    id: `${feature.properties.shapeName}-${featureIndex}-${polygonIndex}`,
    name: feature.properties.shapeName,
    path: polygonToPath(polygon),
  }));
});

let mapMinX = Number.POSITIVE_INFINITY;
let mapMaxX = Number.NEGATIVE_INFINITY;
let mapMinY = Number.POSITIVE_INFINITY;
let mapMaxY = Number.NEGATIVE_INFINITY;

omanGovernorates.features.forEach((feature) => {
  visitCoordinates(feature.geometry.coordinates as readonly unknown[], (point) => {
    const projected = project(point[0], point[1]);
    mapMinX = Math.min(mapMinX, projected.x);
    mapMaxX = Math.max(mapMaxX, projected.x);
    mapMinY = Math.min(mapMinY, projected.y);
    mapMaxY = Math.max(mapMaxY, projected.y);
  });
});

CITY_DATA.forEach((city) => {
  const projected = project(city.lng, city.lat);
  mapMinX = Math.min(mapMinX, projected.x);
  mapMaxX = Math.max(mapMaxX, projected.x);
  mapMinY = Math.min(mapMinY, projected.y);
  mapMaxY = Math.max(mapMaxY, projected.y);
});

const PROJECTED_CITIES = CITY_DATA.reduce<Record<CityId, ProjectedPoint>>((result, city) => {
  result[city.id] = project(city.lng, city.lat);
  return result;
}, {} as Record<CityId, ProjectedPoint>);

function pointOnQuadratic(
  start: ProjectedPoint,
  control: ProjectedPoint,
  end: ProjectedPoint,
  t: number,
): ProjectedPoint {
  const inverse = 1 - t;
  return {
    x: inverse * inverse * start.x + 2 * inverse * t * control.x + t * t * end.x,
    y: inverse * inverse * start.y + 2 * inverse * t * control.y + t * t * end.y,
  };
}

function createRouteGeometry(route: LogisticsRoute): RouteGeometry {
  const start = PROJECTED_CITIES[route.from];
  const end = PROJECTED_CITIES[route.to];
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy) || 1;
  const normalX = -dy / length;
  const normalY = dx / length;
  const curveDirection = route.curve >= 0 ? 1 : -1;
  const control = {
    x: midX + normalX * route.curve,
    y: midY + normalY * route.curve,
  };
  const midpoint = pointOnQuadratic(start, control, end, 0.5);

  return {
    control,
    end,
    labelPoint: {
      x: midpoint.x + normalX * 24 * curveDirection,
      y: midpoint.y + normalY * 24 * curveDirection,
    },
    path: `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} Q ${control.x.toFixed(2)} ${control.y.toFixed(2)} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
    start,
  };
}

const ROUTE_GEOMETRIES = ROUTES.reduce<Record<string, RouteGeometry>>((result, route) => {
  result[route.id] = createRouteGeometry(route);
  return result;
}, {});

const CITY_ROUTES = CITY_DATA.reduce<Record<CityId, LogisticsRoute[]>>((result, city) => {
  result[city.id] = ROUTES.filter((route) => route.from === city.id || route.to === city.id);
  return result;
}, {} as Record<CityId, LogisticsRoute[]>);

const TOPO_LINES = Array.from({ length: 13 }, (_, index) => {
  const startY = 112 + index * 48;
  let path = `M 38 ${startY}`;
  for (let x = 130; x <= VIEWBOX_WIDTH - 38; x += 72) {
    const amplitude = 10 + index * 1.15;
    const y = startY + Math.sin((x / VIEWBOX_WIDTH) * Math.PI * 2.8 + index * 0.62) * amplitude;
    path += ` S ${Math.max(x - 32, 38)} ${y.toFixed(2)} ${x} ${y.toFixed(2)}`;
  }
  return path;
});

const DIAGONAL_LINES = Array.from({ length: 9 }, (_, index) => {
  const offset = 110 + index * 82;
  return `M ${offset} 60 L ${offset - 220} ${VIEWBOX_HEIGHT - 70}`;
});

function toDisplayPoint(point: ProjectedPoint, zoom: number, pan: Pan) {
  return {
    x: MAP_CENTER.x + (point.x - MAP_CENTER.x) * zoom + pan.x,
    y: MAP_CENTER.y + (point.y - MAP_CENTER.y) * zoom + pan.y,
  };
}

function clampPan(pan: Pan, zoom: number) {
  const marginX = 62;
  const marginY = 58;
  const scaledMinX = MAP_CENTER.x + (mapMinX - MAP_CENTER.x) * zoom;
  const scaledMaxX = MAP_CENTER.x + (mapMaxX - MAP_CENTER.x) * zoom;
  const scaledMinY = MAP_CENTER.y + (mapMinY - MAP_CENTER.y) * zoom;
  const scaledMaxY = MAP_CENTER.y + (mapMaxY - MAP_CENTER.y) * zoom;

  const minPanX = VIEWBOX_WIDTH - marginX - scaledMaxX;
  const maxPanX = marginX - scaledMinX;
  const minPanY = VIEWBOX_HEIGHT - marginY - scaledMaxY;
  const maxPanY = marginY - scaledMinY;

  const clampAxis = (value: number, min: number, max: number) => {
    if (min > max) {
      return (min + max) / 2;
    }

    return clamp(value, min, max);
  };

  return {
    x: clampAxis(pan.x, minPanX, maxPanX),
    y: clampAxis(pan.y, minPanY, maxPanY),
  };
}

function panForZoom(origin: ProjectedPoint, pan: Pan, previousZoom: number, nextZoom: number) {
  const worldPoint = {
    x: MAP_CENTER.x + (origin.x - pan.x - MAP_CENTER.x) / previousZoom,
    y: MAP_CENTER.y + (origin.y - pan.y - MAP_CENTER.y) / previousZoom,
  };

  return {
    x: origin.x - MAP_CENTER.x - (worldPoint.x - MAP_CENTER.x) * nextZoom,
    y: origin.y - MAP_CENTER.y - (worldPoint.y - MAP_CENTER.y) * nextZoom,
  };
}

function liveDotProgress(time: number, route: LogisticsRoute, offset: number) {
  return ((time + offset) % route.duration) / route.duration;
}

export default function OmanLogisticsMap({
  highlightedRouteId,
  trackedShipment = null,
}: OmanLogisticsMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPan: Pan;
  } | null>(null);

  const [hoveredCityId, setHoveredCityId] = useState<CityId | null>(null);
  const [activeCityId, setActiveCityId] = useState<CityId | null>(null);
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Pan>({ x: 0, y: 0 });

  useEffect(() => {
    let frameId = 0;

    const animate = (now: number) => {
      setTime(now * 0.001);
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const updateZoom = (nextZoom: number, origin = MAP_CENTER) => {
    const clampedZoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
    const nextPan = clampPan(panForZoom(origin, pan, zoom, clampedZoom), clampedZoom);
    setZoom(clampedZoom);
    setPan(nextPan);
  };

  const centerOnProjectedPoint = (point: ProjectedPoint, nextZoom = zoom) => {
    const clampedZoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
    setZoom(clampedZoom);
    setPan(
      clampPan(
        {
          x: -(point.x - MAP_CENTER.x) * clampedZoom,
          y: -(point.y - MAP_CENTER.y) * clampedZoom,
        },
        clampedZoom,
      ),
    );
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActiveCityId(null);
    setHoveredRouteId(null);
  };

  const handleWheel = (event: React.WheelEvent<SVGSVGElement>) => {
    if (!event.ctrlKey && !event.metaKey) {
      return;
    }

    event.preventDefault();
    const bounds = mapRef.current?.getBoundingClientRect();
    if (!bounds) {
      return;
    }

    const origin = {
      x: ((event.clientX - bounds.left) / bounds.width) * VIEWBOX_WIDTH,
      y: ((event.clientY - bounds.top) / bounds.height) * VIEWBOX_HEIGHT,
    };
    const factor = event.deltaY > 0 ? 0.92 : 1.08;
    updateZoom(zoom * factor, origin);
  };

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.pointerType !== 'mouse') {
      return;
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startPan: pan,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const dragState = dragRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) {
      return;
    }

    const bounds = mapRef.current?.getBoundingClientRect();
    if (!bounds) {
      return;
    }

    const deltaX = ((event.clientX - dragState.startClientX) / bounds.width) * VIEWBOX_WIDTH;
    const deltaY = ((event.clientY - dragState.startClientY) / bounds.height) * VIEWBOX_HEIGHT;
    setPan(
      clampPan(
        {
          x: dragState.startPan.x + deltaX,
          y: dragState.startPan.y + deltaY,
        },
        zoom,
      ),
    );
  };

  const handlePointerUp = (event: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  };

  const overlayCity = hoveredCityId
    ? CITY_DATA.find((city) => city.id === hoveredCityId) ?? null
    : activeCityId
      ? CITY_DATA.find((city) => city.id === activeCityId) ?? null
      : null;
  const overlayCityPoint = overlayCity ? toDisplayPoint(PROJECTED_CITIES[overlayCity.id], zoom, pan) : null;
  const hoveredRoute = hoveredRouteId ? ROUTES.find((route) => route.id === hoveredRouteId) ?? null : null;
  const hoveredRouteGeometry = hoveredRoute ? ROUTE_GEOMETRIES[hoveredRoute.id] : null;
  const trackedRoute = trackedShipment ? ROUTES.find((route) => route.id === trackedShipment.routeId) ?? null : null;
  const trackedWorldPoint =
    trackedShipment && trackedRoute
      ? pointOnQuadratic(
          ROUTE_GEOMETRIES[trackedRoute.id].start,
          ROUTE_GEOMETRIES[trackedRoute.id].control,
          ROUTE_GEOMETRIES[trackedRoute.id].end,
          trackedShipment.progress,
        )
      : null;
  const trackedPoint =
    trackedWorldPoint
      ? toDisplayPoint(trackedWorldPoint, zoom, pan)
      : null;

  return (
    <div
      ref={mapRef}
      className="relative isolate overflow-hidden rounded-[30px] border border-white/10 bg-[#061018] shadow-[0_35px_120px_rgba(0,0,0,0.42)]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(47,186,205,0.18),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(253,180,75,0.16),transparent_34%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:90px_90px]" />

      <div className="pointer-events-none absolute left-4 top-4 z-20 flex flex-wrap gap-2">
        <span className="rounded-full border border-[#FDB44B]/25 bg-[#0A1621]/88 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#FFE5B6]">
          5 Live Lanes
        </span>
        <span className="rounded-full border border-white/10 bg-[#08131C]/88 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/68">
          Use +/- to zoom
        </span>
      </div>

      <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => updateZoom(zoom + 0.18)}
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-[#08131C]/88 text-white/78 transition hover:border-[#37C5D6]/35 hover:text-white"
          aria-label="Zoom in"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => updateZoom(zoom - 0.18)}
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-[#08131C]/88 text-white/78 transition hover:border-[#37C5D6]/35 hover:text-white"
          aria-label="Zoom out"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={resetView}
          className="flex h-10 items-center gap-2 rounded-2xl border border-white/10 bg-[#08131C]/88 px-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/72 transition hover:border-[#FDB44B]/35 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <svg
        viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
        className="relative z-10 h-[340px] w-full select-none md:h-[400px] lg:h-[520px] xl:h-[560px] 2xl:h-[600px]"
        role="img"
        aria-label="Interactive Oman domestic logistics map"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
      >
        <defs>
          <linearGradient id="seaGradient" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#07111A" />
            <stop offset="50%" stopColor="#0A1622" />
            <stop offset="100%" stopColor="#06131D" />
          </linearGradient>
          <linearGradient id="landGradient" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#66553F" />
            <stop offset="45%" stopColor="#5A4D3B" />
            <stop offset="100%" stopColor="#40372B" />
          </linearGradient>
          <linearGradient id="landSheen" x1="0%" x2="100%" y1="0%" y2="0%">
            <stop offset="0%" stopColor="rgba(255,224,171,0.18)" />
            <stop offset="100%" stopColor="rgba(255,224,171,0)" />
          </linearGradient>
          <linearGradient id="routeGold" x1="0%" x2="100%" y1="0%" y2="0%">
            <stop offset="0%" stopColor="#FFE8B4" />
            <stop offset="52%" stopColor="#FDB44B" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
          <linearGradient id="routeTeal" x1="0%" x2="100%" y1="0%" y2="0%">
            <stop offset="0%" stopColor="#C9FBFF" />
            <stop offset="56%" stopColor="#73E7EF" />
            <stop offset="100%" stopColor="#37C5D6" />
          </linearGradient>
          <radialGradient id="muscatGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF3D7" />
            <stop offset="45%" stopColor="#FDB44B" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FDB44B" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#73E7EF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#37C5D6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="supportGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="40%" stopColor="#BDEBF0" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#89EEF5" stopOpacity="0" />
          </radialGradient>
          <filter id="landShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="14" floodColor="rgba(0,0,0,0.34)" stdDeviation="24" />
          </filter>
          <filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur result="blur" stdDeviation="8" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="routeGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
          <filter id="labelShadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="3" floodColor="rgba(0,0,0,0.42)" stdDeviation="5" />
          </filter>
          <clipPath id="omanClip">
            <path d={GOVERNORATE_PATHS.map((shape) => shape.path).join(' ')} />
          </clipPath>
        </defs>

        <rect fill="url(#seaGradient)" height={VIEWBOX_HEIGHT} width={VIEWBOX_WIDTH} x={0} y={0} />

        <g
          transform={`translate(${pan.x.toFixed(2)} ${pan.y.toFixed(2)}) translate(${MAP_CENTER.x} ${MAP_CENTER.y}) scale(${zoom.toFixed(3)}) translate(${-MAP_CENTER.x} ${-MAP_CENTER.y})`}
        >
          <g filter="url(#landShadow)">
            {GOVERNORATE_PATHS.map((shape) => (
              <path
                key={shape.id}
                d={shape.path}
                fill="url(#landGradient)"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.3"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>

          <g clipPath="url(#omanClip)">
            <rect
              fill="url(#landSheen)"
              height={VIEWBOX_HEIGHT}
              opacity={0.9}
              width={VIEWBOX_WIDTH}
              x={0}
              y={0}
            />
            {TOPO_LINES.map((path, index) => (
              <path
                key={`topo-${index}`}
                d={path}
                fill="none"
                opacity={0.18 + index * 0.01}
                stroke="rgba(255, 233, 193, 0.16)"
                strokeWidth={1.15}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {DIAGONAL_LINES.map((path, index) => (
              <path
                key={`diag-${index}`}
                d={path}
                fill="none"
                opacity={0.08}
                stroke="rgba(255,255,255,0.18)"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>

          {GOVERNORATE_PATHS.map((shape) => (
            <path
              key={`${shape.id}-outline`}
              d={shape.path}
              fill="none"
              stroke="rgba(248, 234, 204, 0.08)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          {ROUTES.map((route) => {
            const geometry = ROUTE_GEOMETRIES[route.id];
            const isTracked = highlightedRouteId === route.id;
            const isHoveredRoute = hoveredRouteId === route.id;
            const isActiveCityRoute =
              activeCityId !== null && (route.from === activeCityId || route.to === activeCityId);
            const hasCityFilter = activeCityId !== null;
            const isEmphasis = isTracked || isHoveredRoute || isActiveCityRoute;
            const baseOpacity = hasCityFilter ? (isEmphasis ? 0.98 : 0.14) : isEmphasis ? 0.92 : 0.4;
            const stroke = isTracked || route.colorMode === 'primary' ? 'url(#routeGold)' : 'url(#routeTeal)';
            const strokeWidth = isEmphasis ? 3.15 : 2.2;
            const routeLabelWidth = route.label.length * 8.1 + 28;

            return (
              <g key={route.id}>
                <path
                  d={geometry.path}
                  fill="none"
                  filter="url(#routeGlow)"
                  opacity={baseOpacity * 0.5}
                  stroke={stroke}
                  strokeWidth={strokeWidth + 4.2}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={geometry.path}
                  fill="none"
                  opacity={baseOpacity}
                  stroke={stroke}
                  strokeLinecap="round"
                  strokeWidth={strokeWidth}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={geometry.path}
                  fill="none"
                  opacity={0}
                  stroke="transparent"
                  strokeWidth={16}
                  vectorEffect="non-scaling-stroke"
                  onMouseEnter={() => setHoveredRouteId(route.id)}
                  onMouseLeave={() => setHoveredRouteId(null)}
                />
                <g
                  filter="url(#labelShadow)"
                  opacity={isEmphasis ? 0.92 : hoveredCityId === null ? 0.58 : 0.24}
                  transform={`translate(${geometry.labelPoint.x.toFixed(2)} ${geometry.labelPoint.y.toFixed(2)})`}
                >
                  <rect
                    x={-routeLabelWidth / 2}
                    y={-14}
                    width={routeLabelWidth}
                    height={26}
                    rx={13}
                    fill="rgba(7, 17, 26, 0.82)"
                    stroke={isEmphasis ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.06)'}
                    vectorEffect="non-scaling-stroke"
                  />
                  <text
                    fill={isTracked || route.colorMode === 'primary' ? '#FFE1A8' : '#A6EEF5'}
                    fontFamily="Inter, Arial, sans-serif"
                    fontSize="11"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    paintOrder="stroke"
                    stroke="#07111A"
                    strokeWidth="3"
                    textAnchor="middle"
                    y={4}
                  >
                    {route.label}
                  </text>
                </g>
              </g>
            );
          })}

          {ROUTES.map((route) => {
            const geometry = ROUTE_GEOMETRIES[route.id];
            const isTracked = highlightedRouteId === route.id;
            const isHoveredRoute = hoveredRouteId === route.id;
            const isActiveCityRoute =
              activeCityId !== null && (route.from === activeCityId || route.to === activeCityId);
            const hasCityFilter = activeCityId !== null;
            const isEmphasis = isTracked || isHoveredRoute || isActiveCityRoute;
            const headColor = isTracked || route.colorMode === 'primary' ? '#FDB44B' : '#37C5D6';
            const tailColor = isTracked || route.colorMode === 'primary' ? '#FFE9BE' : '#A4F3FA';
            const routeOpacity = hasCityFilter ? (isEmphasis ? 1 : 0.08) : isEmphasis ? 1 : 0.56;

            return Array.from({ length: 3 }, (_, index) => {
              const progress = liveDotProgress(time, route, index * 0.55);
              const point = pointOnQuadratic(geometry.start, geometry.control, geometry.end, progress);
              const radius = index === 0 ? (isEmphasis ? 5.8 : 4.7) : 3.8 - index * 0.6;
              const opacity = (index === 0 ? 0.96 : 0.42 - index * 0.08) * routeOpacity;

              return (
                <g key={`${route.id}-dot-${index}`}>
                  <circle
                    cx={point.x}
                    cy={point.y}
                    fill={index === 0 ? headColor : tailColor}
                    filter="url(#softGlow)"
                    opacity={opacity}
                    r={radius + 2.8}
                  />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    fill={index === 0 ? headColor : tailColor}
                    opacity={opacity}
                    r={radius}
                  />
                </g>
              );
            });
          })}

          {CITY_DATA.map((city) => {
            const point = PROJECTED_CITIES[city.id];
            const isHovered = hoveredCityId === city.id;
            const isActive = activeCityId === city.id;
            const connectedRoutes = CITY_ROUTES[city.id];
            const muscatPulse = city.id === 'muscat' ? 1 + Math.sin(time * 2.8) * 0.08 : 1;
            const glowRadius =
              city.prominence === 'primary'
                ? city.markerSize * 2.8 * muscatPulse
                : city.prominence === 'secondary'
                  ? city.markerSize * 2.2
                  : city.markerSize * 1.9;
            const outerFill =
              city.prominence === 'primary'
                ? 'url(#muscatGlow)'
                : city.prominence === 'secondary'
                  ? 'url(#hubGlow)'
                  : 'url(#supportGlow)';

            return (
              <g
                key={city.id}
                className="cursor-pointer"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveCityId((current) => (current === city.id ? null : city.id));
                }}
                onPointerDown={(event) => event.stopPropagation()}
                onMouseEnter={() => setHoveredCityId(city.id)}
                onMouseLeave={() => setHoveredCityId(null)}
              >
                <circle
                  cx={point.x}
                  cy={point.y}
                  fill={outerFill}
                  filter="url(#softGlow)"
                  opacity={isHovered || isActive ? 0.95 : city.prominence === 'primary' ? 0.82 : 0.68}
                  r={glowRadius}
                />
                <circle
                  cx={point.x}
                  cy={point.y}
                  fill={city.prominence === 'primary' ? '#FDB44B' : '#37C5D6'}
                  opacity={isHovered || isActive ? 0.84 : 0.24}
                  r={city.markerSize * 1.3}
                />
                <circle
                  cx={point.x}
                  cy={point.y}
                  fill={city.prominence === 'primary' ? '#FFF3D2' : '#E8FCFF'}
                  r={Math.max(3, city.markerSize * 0.42)}
                />
                <circle
                  cx={point.x}
                  cy={point.y}
                  fill="none"
                  opacity={isActive ? 0.9 : 0.34}
                  r={city.markerSize * 1.75}
                  stroke={city.prominence === 'primary' ? '#FDB44B' : '#89EEF5'}
                  strokeWidth="1.4"
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  fill="#F8FBFF"
                  fontFamily="Inter, Arial, sans-serif"
                  fontSize={city.prominence === 'primary' ? '15' : '13'}
                  fontWeight="800"
                  letterSpacing="0.02em"
                  paintOrder="stroke"
                  stroke="#08111A"
                  strokeWidth="5"
                  x={point.x + city.labelDx}
                  y={point.y + city.labelDy}
                >
                  {city.name}
                </text>
                <text
                  fill={city.prominence === 'primary' ? '#FFE0A4' : 'rgba(255,255,255,0.76)'}
                  fontFamily="Inter, Arial, sans-serif"
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="0.12em"
                  paintOrder="stroke"
                  stroke="#08111A"
                  strokeWidth="4"
                  x={point.x + city.labelDx}
                  y={point.y + city.labelDy + 15}
                >
                  {connectedRoutes.length > 0 ? city.subtitle.toUpperCase() : 'SUPPORT'}
                </text>
              </g>
            );
          })}
        </g>

        {trackedShipment && trackedPoint ? (
          <g pointerEvents="none">
            <circle
              cx={trackedPoint.x}
              cy={trackedPoint.y}
              fill="#FDB44B"
              filter="url(#softGlow)"
              opacity={0.24}
              r={18 + Math.sin(time * 3.4) * 4}
            />
            <circle
              cx={trackedPoint.x}
              cy={trackedPoint.y}
              fill="none"
              opacity={0.88}
              r={10}
              stroke="#FFE8B4"
              strokeWidth="2"
            />
            <circle
              cx={trackedPoint.x}
              cy={trackedPoint.y}
              fill="#FFF4DA"
              r={5.2}
            />
          </g>
        ) : null}
      </svg>

      <div className="pointer-events-none absolute bottom-4 left-4 z-20 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.24em] text-white/46">
        <div className="rounded-full border border-white/10 bg-[#08131C]/86 px-3 py-1.5">
          <span className="mr-2 text-[#37C5D6]">
            <Move className="inline h-3.5 w-3.5" />
          </span>
          Drag to pan
        </div>
        <div className="rounded-full border border-white/10 bg-[#08131C]/86 px-3 py-1.5">
          <span className="mr-2 text-[#FDB44B]">Click</span>
          City or card to focus
        </div>
      </div>

      {overlayCity && overlayCityPoint ? (
        <div
          className="pointer-events-none absolute z-30 min-w-[230px] rounded-2xl border border-white/12 bg-[#08131D]/92 px-4 py-3 text-white shadow-[0_24px_50px_rgba(0,0,0,0.38)] backdrop-blur-xl"
          style={{
            left: `${(overlayCityPoint.x / VIEWBOX_WIDTH) * 100}%`,
            top: `${(overlayCityPoint.y / VIEWBOX_HEIGHT) * 100}%`,
            transform: 'translate(-50%, calc(-100% - 20px))',
          }}
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#FDB44B]">
            {overlayCity.subtitle}
          </div>
          <div className="mt-1 text-lg font-black tracking-tight text-white">{overlayCity.name}</div>
          <div className="mt-2 text-sm leading-6 text-white/72">
            {CITY_ROUTES[overlayCity.id].length} active domestic lane
            {CITY_ROUTES[overlayCity.id].length > 1 ? 's' : ''} visible from this city.
          </div>
        </div>
      ) : null}

      {hoveredRoute && hoveredRouteGeometry ? (
        <div
          className="pointer-events-none absolute z-30 min-w-[240px] rounded-2xl border border-white/12 bg-[#08131D]/92 px-4 py-3 text-white shadow-[0_24px_50px_rgba(0,0,0,0.38)] backdrop-blur-xl"
          style={{
            left: `${(toDisplayPoint(hoveredRouteGeometry.labelPoint, zoom, pan).x / VIEWBOX_WIDTH) * 100}%`,
            top: `${(toDisplayPoint(hoveredRouteGeometry.labelPoint, zoom, pan).y / VIEWBOX_HEIGHT) * 100}%`,
            transform: 'translate(-50%, calc(-100% - 24px))',
          }}
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#37C5D6]">
            Route Lane
          </div>
          <div className="mt-1 text-lg font-black tracking-tight text-white">{hoveredRoute.label}</div>
          <div className="mt-2 text-sm leading-6 text-white/72">
            {CITY_LOOKUP[hoveredRoute.from].name} to {CITY_LOOKUP[hoveredRoute.to].name}
            {' '}with a {hoveredRoute.duration.toFixed(1)}s live loop.
          </div>
        </div>
      ) : null}

      {trackedShipment && trackedPoint && trackedRoute && trackedWorldPoint ? (
        <div
          className="absolute z-30 min-w-[250px] cursor-pointer rounded-2xl border border-[#FDB44B]/20 bg-[#0A141E]/94 px-4 py-3 text-white shadow-[0_24px_55px_rgba(0,0,0,0.42)] backdrop-blur-xl transition hover:border-[#37C5D6]/30 hover:bg-[#0D1824]/96"
          onClick={() => centerOnProjectedPoint(trackedWorldPoint, Math.max(zoom, 1.35))}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              centerOnProjectedPoint(trackedWorldPoint, Math.max(zoom, 1.35));
            }
          }}
          role="button"
          tabIndex={0}
          style={{
            left: `${(trackedPoint.x / VIEWBOX_WIDTH) * 100}%`,
            top: `${(trackedPoint.y / VIEWBOX_HEIGHT) * 100}%`,
            transform: 'translate(-50%, calc(-100% - 28px))',
          }}
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#FDB44B]">
            Active Shipment
          </div>
          <div className="mt-1 text-lg font-black tracking-tight text-white">
            {trackedShipment.trackingNumber}
          </div>
          <div className="mt-2 text-sm leading-6 text-white/72">
            {trackedShipment.status} on {trackedRoute.label.toLowerCase()}.
            {' '}{trackedShipment.currentCheckpoint}.
          </div>
          <div className="mt-3 inline-flex items-center rounded-full border border-white/12 bg-white/6 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/76">
            Focus Shipment
          </div>
        </div>
      ) : null}

      <div className="pointer-events-none absolute bottom-4 right-4 z-20 rounded-full border border-white/10 bg-[#08131C]/84 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/55">
        Zoom {zoom.toFixed(1)}x
      </div>
    </div>
  );
}
