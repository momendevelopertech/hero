import React, { useEffect, useState } from 'react';
import { ArrowRight, Clock3, MapPin, Package, Search, ShieldCheck, Truck } from 'lucide-react';
import OmanLogisticsMap from './OmanLogisticsMap';
import {
  MOCK_SHIPMENTS,
  ROUTE_LOOKUP,
  ROUTES,
  type MockShipment,
} from '../data/logisticsNetwork';

const TRACKABLE_ROUTES = ROUTES.map(({ id, keywords }) => ({ id, keywords }));
const SAMPLE_SHIPMENTS = MOCK_SHIPMENTS.slice(0, 5);

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-shell rounded-full px-3 py-1.5 text-[11px] text-white/74">
      <span className="mr-2 font-semibold text-[#FDB44B]">{value}</span>
      {label}
    </div>
  );
}

function ServiceCard({
  description,
  icon,
  title,
}: {
  description: string;
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="section-card rounded-[28px] p-5">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/6 text-[#FDB44B]">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-black tracking-tight text-white">{title}</h3>
      <p className="mt-2 text-sm leading-7 text-white/66">{description}</p>
    </div>
  );
}

function TrustMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-white/8 bg-white/[0.03] px-4 py-4 text-center">
      <div className="text-[1.6rem] font-black tracking-tight text-white">{value}</div>
      <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/48">
        {label}
      </div>
    </div>
  );
}

function ShipmentStatusCard({
  shipment,
}: {
  shipment: MockShipment;
}) {
  const route = ROUTE_LOOKUP[shipment.routeId];

  return (
    <div className="glass-shell rounded-[24px] px-4 py-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#FDB44B]">
            Live Shipment
          </div>
          <div className="mt-1 text-lg font-black tracking-tight text-white md:text-xl">
            {shipment.trackingNumber}
          </div>
        </div>
        <div className="rounded-full border border-[#37C5D6]/20 bg-[#081720]/70 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9FE7F0]">
          {shipment.status}
        </div>
      </div>

      <div className="mt-3 grid gap-2.5 md:grid-cols-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/42">
            Active Route
          </div>
          <div className="mt-1 text-[13px] font-bold text-white md:text-sm">{route.label}</div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/42">
            Checkpoint
          </div>
          <div className="mt-1 text-[13px] font-bold text-white md:text-sm">{shipment.currentCheckpoint}</div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/42">
            ETA
          </div>
          <div className="mt-1 text-[13px] font-bold text-white md:text-sm">{shipment.eta}</div>
        </div>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/8">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#37C5D6] via-[#FDB44B] to-[#F97316]"
          style={{ width: `${Math.round(shipment.progress * 100)}%` }}
        />
      </div>
      <div className="mt-1.5 text-[12px] leading-5 text-white/66 md:text-sm md:leading-6">
        {shipment.laneNote}
      </div>
    </div>
  );
}

const HeroSection: React.FC = () => {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  const [highlightedRouteId, setHighlightedRouteId] = useState<string>('muscat-salalah');
  const [routeCursor, setRouteCursor] = useState(0);
  const [activeShipment, setActiveShipment] = useState<MockShipment | null>(MOCK_SHIPMENTS[0]);

  useEffect(() => {
    const frameId = requestAnimationFrame(() => setIsLoaded(true));
    return () => cancelAnimationFrame(frameId);
  }, []);

  const focusRoute = (routeId: string) => {
    setHighlightedRouteId(routeId);

    const routeIndex = TRACKABLE_ROUTES.findIndex((route) => route.id === routeId);
    if (routeIndex >= 0) {
      setRouteCursor(routeIndex);
    }
  };

  const focusShipment = (shipment: MockShipment) => {
    setTrackingNumber(shipment.trackingNumber);
    setActiveShipment(shipment);
    focusRoute(shipment.routeId);
  };

  const focusRouteOnly = (routeId: string) => {
    setActiveShipment(null);
    focusRoute(routeId);
  };

  const handleTrackRoute = () => {
    const normalized = trackingNumber.trim().toLowerCase();

    if (normalized) {
      const matchedShipment = MOCK_SHIPMENTS.find(
        (shipment) => shipment.trackingNumber.toLowerCase() === normalized,
      );

      if (matchedShipment) {
        focusShipment(matchedShipment);
        return;
      }

      const matchedShipmentByPartial = MOCK_SHIPMENTS.find((shipment) =>
        shipment.trackingNumber.toLowerCase().includes(normalized),
      );

      if (matchedShipmentByPartial) {
        focusShipment(matchedShipmentByPartial);
        return;
      }

      const matchedRoute = TRACKABLE_ROUTES.find((route) =>
        route.keywords.some((keyword) => normalized.includes(keyword)),
      );

      if (matchedRoute) {
        focusRouteOnly(matchedRoute.id);
        return;
      }
    }

    const nextCursor = (routeCursor + 1) % TRACKABLE_ROUTES.length;
    focusRouteOnly(TRACKABLE_ROUTES[nextCursor].id);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Montserrat:wght@700;800;900&display=swap');

        html {
          scroll-behavior: smooth;
        }

        @keyframes hero-rise {
          from {
            opacity: 0;
            transform: translateY(22px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes pulse-word {
          0%, 100% {
            text-shadow: 0 0 16px rgba(253, 180, 75, 0.18);
          }
          50% {
            text-shadow: 0 0 30px rgba(55, 197, 214, 0.22);
          }
        }

        @keyframes glass-shimmer {
          0% {
            transform: translateX(-120%);
          }
          100% {
            transform: translateX(140%);
          }
        }

        .hero-rise {
          opacity: 0;
        }

        .hero-rise.is-loaded {
          animation: hero-rise 0.78s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .hero-delay-1 {
          animation-delay: 0.12s;
        }

        .hero-delay-2 {
          animation-delay: 0.24s;
        }

        .hero-delay-3 {
          animation-delay: 0.34s;
        }

        .pulse-word {
          animation: pulse-word 3.8s ease-in-out infinite;
        }

        .glass-shell {
          background: linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03));
          backdrop-filter: blur(18px);
          border: 1px solid rgba(255,255,255,0.08);
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,0.04),
            0 18px 56px rgba(0, 0, 0, 0.24);
        }

        .section-card {
          background: linear-gradient(145deg, rgba(255,255,255,0.07), rgba(255,255,255,0.03));
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255,255,255,0.08);
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,0.04),
            0 16px 40px rgba(0,0,0,0.18);
        }

        .button-sheen::after {
          content: '';
          position: absolute;
          inset: -1px;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent);
          animation: glass-shimmer 2.8s ease-in-out infinite;
        }
      `}</style>

      <section id="hero" className="relative bg-[#05080F] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(55,197,214,0.12),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(253,180,75,0.12),transparent_34%)]" />
        <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:120px_120px]" />
        <div className="absolute right-[-10rem] top-[-8rem] h-[24rem] w-[24rem] rounded-full bg-[#37C5D6]/10 blur-3xl" />
        <div className="absolute bottom-[-10rem] left-[-6rem] h-[24rem] w-[24rem] rounded-full bg-[#FDB44B]/10 blur-3xl" />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-4 md:px-8 lg:px-12">
          <div className="pointer-events-auto flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F97316] shadow-[0_16px_40px_rgba(249,115,22,0.3)]">
              <Package className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.38em] text-white/45">
                Parcel Express
              </div>
              <div className="text-lg font-black tracking-tight text-white">
                parcelexpress<span className="text-[#F97316]">.om</span>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto hidden items-center gap-3 md:flex">
            <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/60">
              Oman Domestic Logistics
            </span>
            <a
              href="#cta"
              className="rounded-full border border-white/12 bg-white/8 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#37C5D6]/40 hover:bg-white/12"
            >
              Book Shipment
            </a>
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-5 pb-10 pt-24 md:px-8 md:pb-12 md:pt-20 lg:px-12 lg:pb-16 lg:pt-28">
          <div className="grid w-full gap-8 lg:grid-cols-[minmax(0,0.74fr)_minmax(0,1.02fr)] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,0.76fr)_minmax(0,1.04fr)] xl:gap-10">
            <div className="max-w-[34rem] lg:max-w-[30rem] xl:max-w-[31rem] 2xl:max-w-[34rem]">
              <div
                className={`hero-rise inline-flex items-center gap-2 rounded-full border border-[#FDB44B]/20 bg-white/[0.04] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FFE7B8] ${isLoaded ? 'is-loaded' : ''}`}
              >
                <span className="relative h-3.5 w-5 overflow-hidden rounded-[3px] border border-white/20">
                  <span className="absolute inset-y-0 left-0 w-[28%] bg-[#D71920]" />
                  <span className="absolute right-0 top-0 h-1/3 w-[72%] bg-white" />
                  <span className="absolute right-0 top-1/3 h-1/3 w-[72%] bg-[#D71920]" />
                  <span className="absolute right-0 bottom-0 h-1/3 w-[72%] bg-[#007A3D]" />
                </span>
                Premium Oman Logistics Platform
              </div>

              <h1
                className={`hero-rise mt-4 font-black leading-[0.9] tracking-[-0.05em] text-white ${isLoaded ? 'is-loaded hero-delay-1' : ''}`}
                style={{
                  fontFamily: 'Montserrat, Inter, sans-serif',
                  fontSize: 'clamp(2.1rem, min(4.15vw, 7.25vh), 4.1rem)',
                }}
              >
                Across
                <br />
                <span className="pulse-word bg-gradient-to-r from-[#FDB44B] via-[#F97316] to-[#37C5D6] bg-clip-text text-transparent">
                  Oman
                </span>
                ,
                <br />
                To Every Door
              </h1>

              <p
                className={`hero-rise mt-3 max-w-xl text-sm leading-6 text-white/66 md:text-[14px] md:leading-6 xl:text-[15px] xl:leading-7 ${isLoaded ? 'is-loaded hero-delay-2' : ''}`}
              >
                A premium domestic logistics network built for the Sultanate only,
                with live corridors linking Muscat to major delivery cities across
                Oman in one focused, high-clarity platform.
              </p>

              <div
                id="track-panel"
                className={`hero-rise pointer-events-auto mt-5 max-w-xl ${isLoaded ? 'is-loaded hero-delay-2' : ''}`}
              >
                <div className="glass-shell flex flex-col gap-2 rounded-[24px] p-2 md:flex-row md:items-center md:p-2.5">
                  <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-black/10 px-4 py-3">
                    <Search className="h-4 w-4 shrink-0 text-white/40" />
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(event) => setTrackingNumber(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          handleTrackRoute();
                        }
                      }}
                      placeholder="Track Salalah, Sohar, Nizwa, Sur, or Khasab routes"
                      className="w-full bg-transparent text-sm font-semibold text-white outline-none placeholder:text-white/28"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleTrackRoute}
                    className="button-sheen relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#FDB44B] via-[#F97316] to-[#F97316] px-6 py-3.5 text-left shadow-[0_16px_40px_rgba(249,115,22,0.26)] transition hover:brightness-105"
                  >
                    <span className="relative z-10 flex items-center justify-between gap-4 text-[11px] font-black uppercase tracking-[0.28em] text-white">
                      Track Route
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/38">
                    Sample IDs
                  </span>
                  {SAMPLE_SHIPMENTS.map((shipment) => (
                    <button
                      key={shipment.trackingNumber}
                      type="button"
                      onClick={() => focusShipment(shipment)}
                      className={`rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] transition ${
                        activeShipment?.trackingNumber === shipment.trackingNumber
                          ? 'border-[#FDB44B]/30 bg-[#FDB44B]/14 text-[#FFE5B6]'
                          : 'border-white/10 bg-white/[0.03] text-white/58 hover:border-[#37C5D6]/30 hover:text-white/80'
                      }`}
                    >
                      {shipment.trackingNumber}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className={`hero-rise pointer-events-auto mt-4 flex flex-wrap gap-2 ${isLoaded ? 'is-loaded hero-delay-3' : ''}`}
              >
                <StatPill label="Primary dispatch control" value="Muscat HQ" />
                <StatPill label="Live corridors" value="5 Lanes" />
                <StatPill label="Domestic focus" value="100% Oman" />
              </div>

              <div
                className={`hero-rise pointer-events-none mt-4 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-white/38 ${isLoaded ? 'is-loaded hero-delay-3' : ''}`}
              >
                <div className="glass-shell flex items-center gap-2 rounded-full px-3.5 py-1.5">
                  <MapPin className="h-4 w-4 text-[#FDB44B]" />
                  Muscat, Sultanate of Oman
                </div>
                <div className="glass-shell flex items-center gap-2 rounded-full px-3.5 py-1.5">
                  <Truck className="h-4 w-4 text-[#37C5D6]" />
                  Interactive domestic route map
                </div>
              </div>

              {activeShipment ? (
                <div
                  className={`hero-rise pointer-events-auto mt-4 max-w-xl ${isLoaded ? 'is-loaded hero-delay-3' : ''}`}
                >
                  <ShipmentStatusCard shipment={activeShipment} />
                </div>
              ) : null}
            </div>

            <div className={`hero-rise w-full self-start lg:pt-4 xl:pl-2 xl:pt-6 ${isLoaded ? 'is-loaded hero-delay-2' : ''}`}>
              <OmanLogisticsMap
                highlightedRouteId={highlightedRouteId}
                trackedShipment={activeShipment}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#0C141D_0%,#15222D_55%,#111C25_100%)] px-5 py-16 text-white md:px-8 lg:px-12">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(253,180,75,0.09),transparent_24%),radial-gradient(circle_at_bottom_right,rgba(55,197,214,0.1),transparent_26%)]" />
        <div className="relative mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <div className="text-[11px] font-semibold uppercase tracking-[0.34em] text-[#FFE0A8]">
              Why Choose ParcelExpress Oman
            </div>
            <h2
              className="mt-3 text-[clamp(2rem,4vw,3.1rem)] font-black leading-[0.96] tracking-[-0.04em] text-white"
              style={{ fontFamily: 'Montserrat, Inter, sans-serif' }}
            >
              Built for premium domestic delivery across the Sultanate.
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/64 md:text-[15px]">
              Clear route visibility, Oman-only operational focus, and a service
              experience designed to feel intentional from dispatch to delivery.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ServiceCard
              description="Guaranteed 24h domestic shipping across governorates with priority dispatch logic."
              icon={<Clock3 className="h-5 w-5" />}
              title="Next-Day Delivery"
            />
            <ServiceCard
              description="Live route visibility with shipment movement from dispatch to delivery handoff."
              icon={<Search className="h-5 w-5" />}
              title="Real-Time Tracking"
            />
            <ServiceCard
              description="Insured shipments with controlled handling and end-to-end protection standards."
              icon={<ShieldCheck className="h-5 w-5" />}
              title="Secure Handling"
            />
            <ServiceCard
              description="Full Oman coverage from Musandam to Dhofar through one domestic-first network."
              icon={<MapPin className="h-5 w-5" />}
              title="100% Oman Coverage"
            />
          </div>

          <div className="mt-10 rounded-[30px] border border-white/8 bg-black/10 p-4 md:p-6">
            <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/48">
              Trust Indicators
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <TrustMetric label="Active Lanes" value="5+" />
              <TrustMetric label="Governorates Covered" value="7" />
              <TrustMetric label="Average Delivery" value="24h" />
              <TrustMetric label="Domestic Focus" value="100%" />
            </div>
          </div>

          <div
            id="cta"
            className="glass-shell mt-10 flex flex-col items-start justify-between gap-5 rounded-[32px] px-6 py-6 md:flex-row md:items-center md:px-8"
          >
            <div className="max-w-2xl">
              <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#FFE0A8]">
                Start Shipping
              </div>
              <h3 className="mt-2 text-2xl font-black tracking-tight text-white">
                Launch your next domestic shipment with ParcelExpress Oman.
              </h3>
              <p className="mt-2 text-sm leading-7 text-white/66">
                Book a shipment, track a live lane, or move directly into your next
                Oman delivery flow.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href="#track-panel"
                className="rounded-full border border-white/12 bg-white/8 px-5 py-3 text-sm font-semibold text-white transition hover:border-[#37C5D6]/40 hover:bg-white/12"
              >
                Track Now
              </a>
              <a
                href="#hero"
                className="button-sheen relative overflow-hidden rounded-full bg-gradient-to-r from-[#FDB44B] via-[#F97316] to-[#F97316] px-6 py-3 text-sm font-bold text-white shadow-[0_16px_40px_rgba(249,115,22,0.24)]"
              >
                <span className="relative z-10">Start Shipping Now</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default HeroSection;
