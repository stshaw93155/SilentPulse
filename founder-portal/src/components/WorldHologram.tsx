'use client'
import { useEffect, useRef, useCallback } from 'react'

const PLAN_COLOR: Record<string, string> = {
    FREE: '#475569', BETA: '#A3FF3F', STARTER: '#38bdf8',
    SOLO: '#818cf8', FREELANCER: '#fb923c', AGENCY: '#f472b6',
    PRO_AGENCY: '#a78bfa', ENTERPRISE: '#22c55e',
}

const CITIES = [
    { name: 'Mumbai', lon: 72.87, lat: 19.07, plan: 'AGENCY' },
    { name: 'Delhi', lon: 77.10, lat: 28.70, plan: 'BETA' },
    { name: 'Bangalore', lon: 77.59, lat: 12.97, plan: 'STARTER' },
    { name: 'Hyderabad', lon: 78.48, lat: 17.38, plan: 'SOLO' },
    { name: 'Chennai', lon: 80.27, lat: 13.08, plan: 'FREELANCER' },
    { name: 'Pune', lon: 73.85, lat: 18.52, plan: 'BETA' },
    { name: 'Kolkata', lon: 88.36, lat: 22.57, plan: 'STARTER' },
    { name: 'New York', lon: -74.00, lat: 40.71, plan: 'PRO_AGENCY' },
    { name: 'San Francisco', lon: -122.41, lat: 37.77, plan: 'ENTERPRISE' },
    { name: 'Chicago', lon: -87.65, lat: 41.85, plan: 'AGENCY' },
    { name: 'London', lon: -0.13, lat: 51.51, plan: 'PRO_AGENCY' },
    { name: 'Paris', lon: 2.35, lat: 48.86, plan: 'AGENCY' },
    { name: 'Berlin', lon: 13.40, lat: 52.52, plan: 'FREELANCER' },
    { name: 'Singapore', lon: 103.82, lat: 1.35, plan: 'ENTERPRISE' },
    { name: 'Bangkok', lon: 100.52, lat: 13.75, plan: 'AGENCY' },
    { name: 'Dubai', lon: 55.27, lat: 25.20, plan: 'ENTERPRISE' },
    { name: 'Lagos', lon: 3.38, lat: 6.52, plan: 'BETA' },
    { name: 'Tokyo', lon: 139.69, lat: 35.68, plan: 'PRO_AGENCY' },
    { name: 'Seoul', lon: 126.98, lat: 37.57, plan: 'AGENCY' },
    { name: 'Sydney', lon: 151.21, lat: -33.87, plan: 'FREELANCER' },
    { name: 'São Paulo', lon: -46.63, lat: -23.55, plan: 'STARTER' },
    { name: 'Toronto', lon: -79.38, lat: 43.65, plan: 'AGENCY' },
    { name: 'Jakarta', lon: 106.85, lat: -6.21, plan: 'STARTER' },
    { name: 'Shanghai', lon: 121.47, lat: 31.23, plan: 'ENTERPRISE' },
    { name: 'Nairobi', lon: 36.82, lat: -1.29, plan: 'STARTER' },
]

interface Props {
    userCount: number
    planDistribution: { plan: string; count: number }[]
}

/* Orthographic projection helpers */
function toRad(d: number) { return d * Math.PI / 180 }

function project(lat: number, lon: number, rotLon: number, rotLat: number, cx: number, cy: number, r: number) {
    const la = toRad(lat)
    const lo = toRad(lon - rotLon)
    const tilt = toRad(rotLat)

    const cosLa = Math.cos(la), sinLa = Math.sin(la)
    const cosLo = Math.cos(lo), sinLo = Math.sin(lo)
    const cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt)

    const x = r * cosLa * sinLo
    const y = r * (sinLa * cosTilt - cosLa * cosLo * sinTilt)
    const visible = cosLa * cosLo * cosTilt + sinLa * sinTilt > 0

    return { x: cx + x, y: cy - y, visible }
}

export default function WorldHologram({ userCount, planDistribution }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const stateRef = useRef({
        rotLon: 70, rotLat: -20,
        dragging: false, lastX: 0, lastY: 0,
        autoSpin: true, animId: 0,
        geoFeatures: null as { type: string; coordinates: number[][][] | number[][][][] }[] | null,
        pulseT: 0,
    })

    useEffect(() => {
        let mounted = true
        const s = stateRef.current

        /* Fetch world geojson */
        fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
            .then(r => r.json())
            .then(async topo => {
                if (!mounted) return
                /* Convert topojson → geojson polygons manually using topojson-client */
                const { feature } = await import('topojson-client')
                const land = feature(topo, topo.objects.countries)
                s.geoFeatures = (land as any).features.map((f: any) => f.geometry)
                    .filter((g: any) => g && (g.type === 'Polygon' || g.type === 'MultiPolygon'))
            })

        function draw() {
            const canvas = canvasRef.current
            if (!canvas || !mounted) return
            const ctx = canvas.getContext('2d')!
            const W = canvas.width, H = canvas.height
            const cx = W / 2, cy = H / 2
            const r = Math.min(W, H) / 2 - 12

            s.pulseT += 0.03
            if (s.autoSpin && !s.dragging) s.rotLon += 0.12

            ctx.clearRect(0, 0, W, H)

            /* ── Atmosphere glow ── */
            const atmo = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.25)
            atmo.addColorStop(0, 'rgba(132,204,22,0.07)')
            atmo.addColorStop(0.5, 'rgba(132,204,22,0.03)')
            atmo.addColorStop(1, 'rgba(132,204,22,0)')
            ctx.beginPath(); ctx.arc(cx, cy, r * 1.25, 0, 2 * Math.PI)
            ctx.fillStyle = atmo; ctx.fill()

            /* ── Ocean sphere (light blue) ── */
            const oceanGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0, cx, cy, r)
            oceanGrad.addColorStop(0, '#e0f2fe')
            oceanGrad.addColorStop(0.5, '#bae6fd')
            oceanGrad.addColorStop(1, '#93c5fd')
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI)
            ctx.fillStyle = oceanGrad; ctx.fill()

            /* ── Clip to sphere ── */
            ctx.save()
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.clip()

            /* ── Graticule (lat/lon grid) ── */
            ctx.strokeStyle = 'rgba(132,204,22,0.18)'; ctx.lineWidth = 0.5
            for (let lon = -180; lon <= 180; lon += 30) {
                ctx.beginPath()
                let first = true
                for (let lat = -90; lat <= 90; lat += 2) {
                    const p = project(lat, lon, s.rotLon, s.rotLat, cx, cy, r)
                    if (!p.visible) { first = true; continue }
                    first ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
                    first = false
                }
                ctx.stroke()
            }
            for (let lat = -60; lat <= 60; lat += 30) {
                ctx.beginPath()
                let first = true
                for (let lon = -180; lon <= 180; lon += 2) {
                    const p = project(lat, lon, s.rotLon, s.rotLat, cx, cy, r)
                    if (!p.visible) { first = true; continue }
                    first ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
                    first = false
                }
                ctx.stroke()
            }
            /* Equator highlight */
            ctx.strokeStyle = 'rgba(132,204,22,0.4)'; ctx.lineWidth = 0.8
            ctx.beginPath(); let firstEq = true
            for (let lon = -180; lon <= 180; lon += 1) {
                const p = project(0, lon, s.rotLon, s.rotLat, cx, cy, r)
                if (!p.visible) { firstEq = true; continue }
                firstEq ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); firstEq = false
            }
            ctx.stroke()

            /* ── Landmasses ── */
            if (s.geoFeatures) {
                for (const geom of s.geoFeatures) {
                    const polys = geom.type === 'Polygon'
                        ? [geom.coordinates as number[][][]]
                        : geom.coordinates as number[][][][]

                    for (const poly of polys) {
                        for (const ring of poly) {
                            ctx.beginPath()
                            let fp = true
                            for (const [ln, la] of ring) {
                                const p = project(la, ln, s.rotLon, s.rotLat, cx, cy, r)
                                if (!p.visible) { fp = true; continue }
                                fp ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); fp = false
                            }
                            ctx.closePath()
                            /* Lime-green land fill matching site accent */
                            ctx.fillStyle = 'rgba(132,204,22,0.22)'
                            ctx.strokeStyle = 'rgba(101,163,13,0.7)'
                            ctx.lineWidth = 0.6
                            ctx.fill(); ctx.stroke()
                        }
                    }
                }
            }

            /* ── City dots ── */
            for (const city of CITIES) {
                const p = project(city.lat, city.lon, s.rotLon, s.rotLat, cx, cy, r)
                if (!p.visible) continue
                const color = PLAN_COLOR[city.plan] || '#A3FF3F'
                const pulse = Math.sin(s.pulseT + city.lon * 0.05) * 0.5 + 0.5

                /* Outer pulse ring */
                const ringR = 5 + pulse * 8
                ctx.beginPath(); ctx.arc(p.x, p.y, ringR, 0, 2 * Math.PI)
                ctx.strokeStyle = color + Math.round(pulse * 0x60).toString(16).padStart(2, '0')
                ctx.lineWidth = 1; ctx.stroke()

                /* Glow */
                const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 7)
                glow.addColorStop(0, color + 'cc')
                glow.addColorStop(1, color + '00')
                ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 2 * Math.PI)
                ctx.fillStyle = glow; ctx.fill()

                /* Core */
                ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 2 * Math.PI)
                ctx.fillStyle = color; ctx.fill()

                /* White spark */
                ctx.beginPath(); ctx.arc(p.x, p.y, 1.2, 0, 2 * Math.PI)
                ctx.fillStyle = '#fff'; ctx.fill()
            }

            ctx.restore()

            /* ── Sphere rim ── */
            const rim = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r)
            rim.addColorStop(0, 'rgba(132,204,22,0)')
            rim.addColorStop(0.7, 'rgba(132,204,22,0.15)')
            rim.addColorStop(1, 'rgba(132,204,22,0.6)')
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI)
            ctx.strokeStyle = 'rgba(132,204,22,0.7)'; ctx.lineWidth = 1.5; ctx.stroke()
            ctx.fillStyle = rim; ctx.fill()

            /* ── Specular highlight ── */
            const spec = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.38, 0, cx - r * 0.38, cy - r * 0.38, r * 0.5)
            spec.addColorStop(0, 'rgba(255,255,255,0.07)')
            spec.addColorStop(1, 'rgba(255,255,255,0)')
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI)
            ctx.fillStyle = spec; ctx.fill()

            s.animId = requestAnimationFrame(draw)
        }

        draw()
        return () => { mounted = false; cancelAnimationFrame(s.animId) }
    }, [])

    /* Resize observer */
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const obs = new ResizeObserver(() => {
            const dpr = window.devicePixelRatio || 1
            const rect = canvas.getBoundingClientRect()
            canvas.width = rect.width * dpr
            canvas.height = rect.height * dpr
            const ctx = canvas.getContext('2d')!
            ctx.scale(dpr, dpr)
        })
        obs.observe(canvas.parentElement!)
        return () => obs.disconnect()
    }, [])

    const onDown = useCallback((e: React.MouseEvent) => {
        stateRef.current.dragging = true
        stateRef.current.lastX = e.clientX
        stateRef.current.lastY = e.clientY
    }, [])
    const onMove = useCallback((e: React.MouseEvent) => {
        const s = stateRef.current
        if (!s.dragging) return
        s.rotLon -= (e.clientX - s.lastX) * 0.4
        s.rotLat += (e.clientY - s.lastY) * 0.3
        s.rotLat = Math.max(-75, Math.min(75, s.rotLat))
        s.lastX = e.clientX; s.lastY = e.clientY
    }, [])
    const onUp = useCallback(() => { stateRef.current.dragging = false }, [])

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            {/* Scanlines */}
            <div style={{
                position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2, borderRadius: 'inherit',
                backgroundImage: 'repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(163,255,63,0.012) 3px,rgba(163,255,63,0.012) 4px)'
            }} />
            {/* Live badge */}
            <div style={{ position: 'absolute', top: 10, right: 12, zIndex: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#84cc16', boxShadow: '0 0 10px #84cc16', animation: 'globepulse 2s infinite' }} />
                <span style={{ fontSize: '0.6rem', color: '#3f6212', fontWeight: 700, letterSpacing: '0.06em' }}>LIVE · {userCount.toLocaleString()}</span>
            </div>
            {/* Drag hint */}
            <div style={{
                position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', zIndex: 4,
                fontSize: '0.6rem', color: 'rgba(63,98,18,0.5)', fontWeight: 600, whiteSpace: 'nowrap'
            }}>
                ⟳ Drag to rotate
            </div>
            <canvas ref={canvasRef}
                style={{ width: '100%', height: '100%', display: 'block', cursor: stateRef.current.dragging ? 'grabbing' : 'grab', borderRadius: 'inherit' }}
                onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp} />
            <style>{`
                @keyframes globepulse {
                    0%,100%{box-shadow:0 0 6px #84cc16;}
                    50%{box-shadow:0 0 18px rgba(132,204,22,0.8),0 0 32px rgba(132,204,22,0.3);}
                }
            `}</style>
        </div>
    )
}
