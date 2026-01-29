'use client'

import { useEffect } from 'react'

export default function CustomCursor() {
    useEffect(() => {
        // Create cursor elements
        const cursor = document.createElement('div')
        const cursorRing = document.createElement('div')

        cursor.className = 'custom-cursor'
        cursorRing.className = 'custom-cursor-ring'

        document.body.appendChild(cursor)
        document.body.appendChild(cursorRing)

        let mouseX = 0
        let mouseY = 0
        let cursorX = 0
        let cursorY = 0
        let ringX = 0
        let ringY = 0

        // Update mouse position
        const updateMousePosition = (e: MouseEvent) => {
            mouseX = e.clientX
            mouseY = e.clientY
        }

        // Animate cursor with smooth following
        const animateCursor = () => {
            // Cursor follows immediately
            cursorX += (mouseX - cursorX) * 0.3
            cursorY += (mouseY - cursorY) * 0.3

            // Ring follows with slight delay for effect
            ringX += (mouseX - ringX) * 0.15
            ringY += (mouseY - ringY) * 0.15

            cursor.style.transform = `translate(${cursorX - 10}px, ${cursorY - 10}px)`
            cursorRing.style.transform = `translate(${ringX - 20}px, ${ringY - 20}px)`

            requestAnimationFrame(animateCursor)
        }

        // Start animation
        document.addEventListener('mousemove', updateMousePosition)
        animateCursor()

        // Cleanup
        return () => {
            document.removeEventListener('mousemove', updateMousePosition)
            cursor.remove()
            cursorRing.remove()
        }
    }, [])

    return null
}
