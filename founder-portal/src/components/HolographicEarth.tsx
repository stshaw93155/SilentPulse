'use client'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function HolographicEarth({ size = 320 }: { size?: number }) {
    const mountRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const mount = mountRef.current
        if (!mount) return

        // Scene
        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000)
        camera.position.z = 2.8

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
        renderer.setSize(size, size)
        renderer.setPixelRatio(window.devicePixelRatio)
        renderer.setClearColor(0x000000, 0)
        mount.appendChild(renderer.domElement)

        // Geometry
        const geo = new THREE.SphereGeometry(1, 48, 48)

        // Outer glow sphere (large translucent)
        const glowMat = new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.04,
            side: THREE.FrontSide,
        })
        const glowSphere = new THREE.Mesh(new THREE.SphereGeometry(1.18, 32, 32), glowMat)
        scene.add(glowSphere)

        // Second glow ring
        const glow2Mat = new THREE.MeshBasicMaterial({
            color: 0x6366f1,
            transparent: true,
            opacity: 0.06,
            side: THREE.FrontSide,
        })
        const glowSphere2 = new THREE.Mesh(new THREE.SphereGeometry(1.08, 32, 32), glow2Mat)
        scene.add(glowSphere2)

        // Wireframe main sphere  
        const wireMat = new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            wireframe: true,
            transparent: true,
            opacity: 0.18,
        })
        const wireSphere = new THREE.Mesh(geo, wireMat)
        scene.add(wireSphere)

        // Solid inner sphere with dark tinted surface
        const solidMat = new THREE.MeshPhongMaterial({
            color: 0x050a18,
            emissive: 0x0a1a3a,
            transparent: true,
            opacity: 0.92,
            shininess: 80,
        })
        const solidSphere = new THREE.Mesh(new THREE.SphereGeometry(0.995, 48, 48), solidMat)
        scene.add(solidSphere)

        // Denser meridian lines overlay
        const merGeo = new THREE.SphereGeometry(1.001, 24, 24)
        const merMat = new THREE.MeshBasicMaterial({
            color: 0x22c55e,
            wireframe: true,
            transparent: true,
            opacity: 0.06,
        })
        const merSphere = new THREE.Mesh(merGeo, merMat)
        scene.add(merSphere)

        // Equator ring
        const ringGeo = new THREE.TorusGeometry(1.02, 0.004, 8, 100)
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.6 })
        const ring = new THREE.Mesh(ringGeo, ringMat)
        scene.add(ring)

        // Orbit ring (tilted)
        const orbitGeo = new THREE.TorusGeometry(1.35, 0.002, 8, 120)
        const orbitMat = new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.4 })
        const orbit = new THREE.Mesh(orbitGeo, orbitMat)
        orbit.rotation.x = Math.PI / 3
        orbit.rotation.z = Math.PI / 6
        scene.add(orbit)

        // Orbit dot (satellite)
        const dotGeo = new THREE.SphereGeometry(0.025, 8, 8)
        const dotMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        const dot = new THREE.Mesh(dotGeo, dotMat)
        scene.add(dot)

        // Hotspot dots on globe surface
        const hotspots: THREE.Mesh[] = []
        const hotspotPositions = [
            [0.2, 0.6, 0.8],   // Europe/Asia
            [-0.7, 0.3, 0.65], // Americas
            [0.4, -0.5, 0.77], // Africa/South
            [0.85, 0.2, 0.48], // East Asia
            [-0.3, 0.85, 0.43],// Greenland
        ]
        hotspotPositions.forEach(([x, y, z]) => {
            const hGeo = new THREE.SphereGeometry(0.022, 8, 8)
            const hMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.9 })
            const h = new THREE.Mesh(hGeo, hMat)
            const len = Math.sqrt(x * x + y * y + z * z)
            h.position.set(x / len, y / len, z / len)
            hotspots.push(h)
            wireSphere.add(h)
        })

        // Lights
        const ambientLight = new THREE.AmbientLight(0x1a2a4a, 2)
        scene.add(ambientLight)
        const pointLight = new THREE.PointLight(0x22d3ee, 3, 10)
        pointLight.position.set(3, 3, 3)
        scene.add(pointLight)
        const pointLight2 = new THREE.PointLight(0x6366f1, 1.5, 10)
        pointLight2.position.set(-3, -1, 2)
        scene.add(pointLight2)

        // Animation
        let frame = 0
        let animId: number
        const animate = () => {
            animId = requestAnimationFrame(animate)
            frame += 0.005

            wireSphere.rotation.y += 0.003
            wireSphere.rotation.x = 0.3 * Math.sin(frame * 0.2)
            solidSphere.rotation.y += 0.003
            merSphere.rotation.y -= 0.001
            merSphere.rotation.x += 0.0005
            ring.rotation.y += 0.002
            glowSphere.rotation.y += 0.001
            orbit.rotation.z += 0.008

            // Satellite on orbit
            const angle = frame * 1.5
            dot.position.x = 1.35 * Math.cos(angle)
            dot.position.z = 1.35 * Math.sin(angle) * Math.cos(Math.PI / 3)
            dot.position.y = 1.35 * Math.sin(angle) * Math.sin(Math.PI / 3)

            // Pulse hotspots
            hotspots.forEach((h, i) => {
                const pulse = 0.6 + 0.4 * Math.sin(frame * 2 + i * 1.2)
                    ; (h.material as THREE.MeshBasicMaterial).opacity = pulse * 0.9
                const s = 0.9 + 0.2 * pulse
                h.scale.set(s, s, s)
            })

            renderer.render(scene, camera)
        }
        animate()

        return () => {
            cancelAnimationFrame(animId)
            renderer.dispose()
            if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
        }
    }, [size])

    return (
        <div
            ref={mountRef}
            style={{
                width: size, height: size,
                filter: 'drop-shadow(0 0 40px rgba(34,211,238,0.35)) drop-shadow(0 0 80px rgba(99,102,241,0.2))',
                borderRadius: '50%',
            }}
        />
    )
}
