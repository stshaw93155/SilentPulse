'use client'
import { useState } from 'react'
import { motion } from 'motion/react'
import {
    ComposableMap,
    Geographies,
    Geography,
    Marker,
    ZoomableGroup,
} from 'react-simple-maps'

/* Free TopoJSON world map (110m resolution) */
const GEO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json'

const PLAN_COLOR: Record<string, string> = {
    FREE: '#475569', BETA: '#A3FF3F', STARTER: '#38bdf8',
    SOLO: '#818cf8', FREELANCER: '#fb923c', AGENCY: '#f472b6',
    PRO_AGENCY: '#a78bfa', ENTERPRISE: '#22c55e',
}

const CITIES = [
    // India
    { name: 'Mumbai', lon: 72.87, lat: 19.07, plan: 'AGENCY' },
    { name: 'Delhi', lon: 77.10, lat: 28.70, plan: 'BETA' },
    { name: 'Bangalore', lon: 77.59, lat: 12.97, plan: 'STARTER' },
    { name: 'Hyderabad', lon: 78.48, lat: 17.38, plan: 'SOLO' },
    { name: 'Chennai', lon: 80.27, lat: 13.08, plan: 'FREELANCER' },
    { name: 'Pune', lon: 73.85, lat: 18.52, plan: 'BETA' },
    { name: 'Kolkata', lon: 88.36, lat: 22.57, plan: 'STARTER' },
    { name: 'Ahmedabad', lon: 72.57, lat: 23.02, plan: 'BETA' },
    { name: 'Jaipur', lon: 75.78, lat: 26.91, plan: 'BETA' },
    { name: 'Chandigarh', lon: 76.79, lat: 30.74, plan: 'SOLO' },
    // USA
    { name: 'New York', lon: -74.00, lat: 40.71, plan: 'PRO_AGENCY' },
    { name: 'San Francisco', lon: -122.41, lat: 37.77, plan: 'ENTERPRISE' },
    { name: 'Chicago', lon: -87.65, lat: 41.85, plan: 'AGENCY' },
    { name: 'Los Angeles', lon: -118.24, lat: 34.05, plan: 'SOLO' },
    { name: 'Austin', lon: -97.74, lat: 30.27, plan: 'FREELANCER' },
    // Europe
    { name: 'London', lon: -0.13, lat: 51.51, plan: 'PRO_AGENCY' },
    { name: 'Paris', lon: 2.35, lat: 48.86, plan: 'AGENCY' },
    { name: 'Berlin', lon: 13.40, lat: 52.52, plan: 'FREELANCER' },
    { name: 'Amsterdam', lon: 4.90, lat: 52.37, plan: 'STARTER' },
    // SE Asia
    { name: 'Singapore', lon: 103.82, lat: 1.35, plan: 'ENTERPRISE' },
    { name: 'Bangkok', lon: 100.52, lat: 13.75, plan: 'AGENCY' },
    { name: 'Jakarta', lon: 106.85, lat: -6.21, plan: 'STARTER' },
    { name: 'Manila', lon: 120.98, lat: 14.60, plan: 'BETA' },
    // Middle East
    { name: 'Dubai', lon: 55.27, lat: 25.20, plan: 'ENTERPRISE' },
    { name: 'Riyadh', lon: 46.72, lat: 24.69, plan: 'AGENCY' },
    // Africa
    { name: 'Lagos', lon: 3.38, lat: 6.52, plan: 'BETA' },
    { name: 'Nairobi', lon: 36.82, lat: -1.29, plan: 'STARTER' },
    // East Asia
    { name: 'Tokyo', lon: 139.69, lat: 35.68, plan: 'PRO_AGENCY' },
    { name: 'Seoul', lon: 126.98, lat: 37.57, plan: 'AGENCY' },
    { name: 'Shanghai', lon: 121.47, lat: 31.23, plan: 'ENTERPRISE' },
    // Oceania
    { name: 'Sydney', lon: 151.21, lat: -33.87, plan: 'FREELANCER' },
    // Latin America
    { name: 'São Paulo', lon: -46.63, lat: -23.55, plan: 'STARTER' },
    { name: 'Mexico City', lon: -99.13, lat: 19.43, plan: 'BETA' },
    // Canada
    { name: 'Toronto', lon: -79.38, lat: 43.65, plan: 'AGENCY' },
]

interface Props {
    userCount: number
    planDistribution: { plan: string; count: number }[]
}

export default function WorldHologram({ userCount, planDistribution }: Props) {
    const [tooltip, setTooltip] = useState<{ name: string; plan: string; x: number; y: number } | null>(null)

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
            {/* Scanline overlay */}
            <div style={{
                position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none',
                backgroundImage: 'repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(163,255,63,0.015) 3px,rgba(163,255,63,0.015) 4px)',
            }} />
            {/* Edge vignette */}
            <div style={{
                position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none',
                background: 'radial-gradient(ellipse 90% 80% at 50% 50%, transparent 60%, #0d1829 100%)',
            }} />

            {/* Live badge */}
            <div style={{ position: 'absolute', top: 10, right: 14, zIndex: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#A3FF3F', boxShadow: '0 0 10px #A3FF3F', animation: 'hpulse 2s infinite' }} />
                <span style={{ fontSize: '0.65rem', color: '#A3FF3F', fontWeight: 700, letterSpacing: '0.05em' }}>
                    LIVE · {userCount.toLocaleString()} USERS
                </span>
            </div>

            {/* Tooltip */}
            {tooltip && (
                <div style={{
                    position: 'absolute', left: tooltip.x + 12, top: tooltip.y - 10, zIndex: 10, pointerEvents: 'none',
                    background: '#0d1829', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 9,
                    padding: '8px 12px', fontSize: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
                }}>
                    <div style={{ fontWeight: 700, color: '#f1f5f9', marginBottom: 2 }}>{tooltip.name}</div>
                    <div style={{ color: PLAN_COLOR[tooltip.plan] || '#94a3b8', fontWeight: 600, fontSize: 11 }}>{tooltip.plan}</div>
                </div>
            )}

            <ComposableMap
                projection="geoMercator"
                projectionConfig={{ scale: 120, center: [20, 10] }}
                style={{ width: '100%', height: '100%' }}
            >
                <ZoomableGroup zoom={1} minZoom={0.8} maxZoom={4}>
                    <Geographies geography={GEO_URL}>
                        {({ geographies }) =>
                            geographies.map(geo => (
                                <Geography
                                    key={geo.rsmKey}
                                    geography={geo}
                                    style={{
                                        default: { fill: 'rgba(129,140,248,0.1)', stroke: 'rgba(129,140,248,0.25)', strokeWidth: 0.5, outline: 'none' },
                                        hover: { fill: 'rgba(163,255,63,0.12)', stroke: 'rgba(163,255,63,0.4)', strokeWidth: 0.75, outline: 'none' },
                                        pressed: { fill: 'rgba(163,255,63,0.15)', outline: 'none' },
                                    }}
                                />
                            ))
                        }
                    </Geographies>

                    {CITIES.map((city, i) => {
                        const color = PLAN_COLOR[city.plan] || '#A3FF3F'
                        return (
                            <Marker
                                key={city.name}
                                coordinates={[city.lon, city.lat]}
                                onMouseEnter={(e: React.MouseEvent) => {
                                    const rect = (e.currentTarget as SVGElement).closest('svg')?.getBoundingClientRect()
                                    if (rect) setTooltip({ name: city.name, plan: city.plan, x: e.clientX - rect.left, y: e.clientY - rect.top })
                                }}
                                onMouseLeave={() => setTooltip(null)}
                            >
                                {/* Pulse ring */}
                                <circle r={7} fill="none" stroke={color} strokeWidth={1} strokeOpacity={0.4}>
                                    <animate attributeName="r" values="5;12;5" dur={`${2.5 + i * 0.12}s`} repeatCount="indefinite" />
                                    <animate attributeName="stroke-opacity" values="0.5;0;0.5" dur={`${2.5 + i * 0.12}s`} repeatCount="indefinite" />
                                </circle>
                                {/* Outer glow ring */}
                                <circle r={4.5} fill={color} fillOpacity={0.15} />
                                {/* Core dot */}
                                <circle r={3} fill={color} fillOpacity={0.95} style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
                                {/* White center */}
                                <circle r={1} fill="#ffffff" fillOpacity={0.9} />
                            </Marker>
                        )
                    })}
                </ZoomableGroup>
            </ComposableMap>

            {/* Plan legend */}
            <div style={{
                position: 'absolute', bottom: 10, left: 14, right: 14, zIndex: 4,
                display: 'flex', gap: 10, flexWrap: 'wrap',
            }}>
                {Object.entries(PLAN_COLOR).filter(([p]) => p !== 'FREE').map(([plan, color]) => (
                    <div key={plan} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: color, boxShadow: `0 0 5px ${color}` }} />
                        <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.45)', fontWeight: 600 }}>{plan}</span>
                    </div>
                ))}
            </div>

            <style>{`
                @keyframes hpulse {
                    0%,100%{box-shadow:0 0 6px #A3FF3F;}
                    50%{box-shadow:0 0 16px #A3FF3F,0 0 30px rgba(163,255,63,0.4);}
                }
            `}</style>
        </div>
    )
}
