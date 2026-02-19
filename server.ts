import { createServer } from 'http'
import { parse } from 'url'
import next from 'next'
import { Server as SocketServer } from 'socket.io'
import { crawlAndCheckLinks } from './src/lib/monitoring/link-crawler'
import prisma from './src/lib/database'

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = 3000

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

app.prepare().then(() => {
    const server = createServer(async (req, res) => {
        try {
            const parsedUrl = parse(req.url!, true)
            await handle(req, res, parsedUrl)
        } catch (err) {
            console.error('Error handling request:', err)
            res.statusCode = 500
            res.end('Internal server error')
        }
    })

    // Initialize Socket.IO
    const io = new SocketServer(server, {
        cors: {
            origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
            methods: ['GET', 'POST']
        }
    })

    console.log('🔌 WebSocket server initialized')

    // WebSocket connection handling
    io.on('connection', (socket) => {
        console.log('✅ Client connected:', socket.id)

        // Subscribe to website updates
        socket.on('subscribe-website', (websiteId: string) => {
            socket.join(`website-${websiteId}`)
            console.log(`📡 Client ${socket.id} subscribed to website ${websiteId}`)
        })

        // Unsubscribe from website
        socket.on('unsubscribe-website', (websiteId: string) => {
            socket.leave(`website-${websiteId}`)
            console.log(`📴 Client ${socket.id} unsubscribed from website ${websiteId}`)
        })

        // START LINK CHECK - Main event handler
        socket.on('start-link-check', async (data: { websiteId: string; userId: string }) => {
            const { websiteId, userId } = data

            console.log(`🚀 Link check requested for website ${websiteId} by user ${userId}`)

            try {
                // Verify ownership
                const website = await prisma.website.findFirst({
                    where: { id: websiteId, userId }
                })

                if (!website) {
                    socket.emit('scan-error', {
                        websiteId,
                        error: 'Unauthorized or website not found'
                    })
                    return
                }

                // Emit scan started
                socket.emit('scan-started', {
                    websiteId,
                    url: website.url,
                    timestamp: new Date().toISOString()
                })

                console.log(`🔍 Starting crawl for ${website.url}`)

                // Crawl and check links with real-time callbacks
                await crawlAndCheckLinks(website.url, {
                    websiteId,
                    maxLinks: 1000, // Limit for safety

                    // Link discovered callback
                    onLinkDiscovered: (link: string, total: number) => {
                        socket.emit('link-found', {
                            websiteId,
                            url: link,
                            totalFound: total
                        })
                    },

                    // Link checked callback
                    onLinkChecked: (result: any) => {
                        socket.emit('link-checked', {
                            websiteId,
                            url: result.url,
                            statusCode: result.statusCode,
                            isWorking: result.isWorking,
                            responseTime: result.responseTime
                        })

                        // If broken, emit detailed error
                        if (!result.isWorking) {
                            socket.emit('link-broken', {
                                websiteId,
                                url: result.url,
                                statusCode: result.statusCode,
                                errorType: result.errorType,
                                errorMessage: result.errorMessage,
                                sourceUrl: result.sourceUrl
                            })

                            // Save to database
                            prisma.brokenLink.findFirst({
                                where: { websiteId, url: result.url }
                            }).then(existing => {
                                if (existing) {
                                    return prisma.brokenLink.update({
                                        where: { id: existing.id },
                                        data: {
                                            statusCode: result.statusCode,
                                            errorType: result.errorType,
                                            lastCheckedAt: new Date(),
                                            isResolved: false
                                        }
                                    })
                                } else {
                                    return prisma.brokenLink.create({
                                        data: {
                                            websiteId,
                                            url: result.url,
                                            statusCode: result.statusCode,
                                            errorType: result.errorType,
                                            sourceUrl: result.sourceUrl || website.url,
                                            isResolved: false
                                        }
                                    })
                                }
                            }).catch((err: Error) => console.error('Error saving broken link:', err))
                        }
                    },

                    // Progress callback
                    onProgress: (stats: any) => {
                        socket.emit('scan-progress', {
                            websiteId,
                            ...stats
                        })
                    }
                })

                // Emit completion
                socket.emit('scan-complete', {
                    websiteId,
                    timestamp: new Date().toISOString()
                })

                console.log(`✅ Crawl complete for ${website.url}`)

            } catch (error: any) {
                console.error('❌ Error during link check:', error)
                socket.emit('scan-error', {
                    websiteId,
                    error: error.message || 'Unknown error occurred'
                })
            }
        })

        socket.on('disconnect', () => {
            console.log('❌ Client disconnected:', socket.id)
        })
    })

        // Make io available globally for other parts of the app
        ; (global as any).io = io

    server.listen(port, () => {
        console.log(`
╔═══════════════════════════════════════╗
║   🚀 BrokFinder Server Ready!        ║
║                                       ║
║   🌐 Next.js: http://${hostname}:${port}   ║
║   🔌 WebSocket: Connected             ║
║                                       ║
╚═══════════════════════════════════════╝
    `)
    })
})
