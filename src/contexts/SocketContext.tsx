'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { io, Socket } from 'socket.io-client'

interface SocketContextType {
    socket: Socket | null
    isConnected: boolean
}

const SocketContext = createContext<SocketContextType>({
    socket: null,
    isConnected: false
})

export function SocketProvider({ children }: { children: ReactNode }) {
    const [socket, setSocket] = useState<Socket | null>(null)
    const [isConnected, setIsConnected] = useState(false)

    useEffect(() => {
        const socketUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

        console.log('🔌 Connecting to WebSocket:', socketUrl)

        const socketInstance = io(socketUrl, {
            autoConnect: true,
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5
        })

        socketInstance.on('connect', () => {
            console.log('✅ WebSocket connected:', socketInstance.id)
            setIsConnected(true)
        })

        socketInstance.on('disconnect', (reason) => {
            console.log('❌ WebSocket disconnected:', reason)
            setIsConnected(false)
        })

        socketInstance.on('connect_error', (error) => {
            console.error('🔴 WebSocket error:', error)
        })

        setSocket(socketInstance)

        return () => {
            console.log('🔌 Disconnecting WebSocket')
            socketInstance.disconnect()
        }
    }, [])

    return (
        <SocketContext.Provider value={{ socket, isConnected }}>
            {children}
        </SocketContext.Provider>
    )
}

export const useSocket = () => useContext(SocketContext)
