'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, Calendar, User, Clock, ArrowRight, CheckCircle } from 'lucide-react'
import styles from './blog.module.css'
import { blogPosts } from '@/lib/blogPosts'

export default function BlogPage() {
    const [email, setEmail] = useState('')
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
    const [message, setMessage] = useState('')

    const handleSubscribe = async () => {
        if (!email || !email.includes('@')) {
            setStatus('error')
            setMessage('Please enter a valid email address.')
            return
        }
        setStatus('loading')
        try {
            const res = await fetch('/api/notifications/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            })
            const data = await res.json()
            if (res.ok) {
                setStatus('success')
                setMessage(data.message || 'Subscribed successfully!')
                setEmail('')
            } else {
                setStatus('error')
                setMessage(data.error || 'Something went wrong. Please try again.')
            }
        } catch {
            setStatus('error')
            setMessage('Network error. Please try again.')
        }
    }

    return (
        <div className={styles.page}>
            <div className={styles.bgOrb1}></div>
            <div className={styles.bgOrb2}></div>
            <div className={styles.container}>
                <Link href="/" className={styles.backLink}>
                    <ArrowLeft size={16} />
                    Back to Home
                </Link>

                <header className={styles.header}>
                    <h1>The SilentPulse <span>Blog</span></h1>
                    <p className={styles.subtitle}>
                        Insights, guides, and best practices for website monitoring and uptime management
                    </p>
                </header>

                <div className={styles.grid}>
                    {blogPosts.map((post) => (
                        <article key={post.id} className={styles.post}>
                            <div className={styles.category}>{post.category}</div>
                            <h2 className={styles.postTitle}>{post.title}</h2>
                            <p className={styles.excerpt}>{post.excerpt}</p>
                            <div className={styles.meta}>
                                <div className={styles.metaItem}>
                                    <User size={14} />
                                    {post.author}
                                </div>
                                <div className={styles.metaItem}>
                                    <Calendar size={14} />
                                    {post.date}
                                </div>
                                <div className={styles.metaItem}>
                                    <Clock size={14} />
                                    {post.readTime}
                                </div>
                            </div>
                            <Link href={`/blog/${post.slug}`} className={styles.readMore}>
                                Read Article
                                <ArrowRight size={16} />
                            </Link>
                        </article>
                    ))}
                </div>

                <section className={styles.cta}>
                    <h2>Stay Updated</h2>
                    <p>
                        Subscribe to our newsletter to get the latest articles and monitoring tips delivered to your inbox.
                    </p>
                    {status === 'success' ? (
                        <div className={styles.successMsg}>
                            <CheckCircle size={20} />
                            {message}
                        </div>
                    ) : (
                        <div className={styles.newsletter}>
                            <input
                                type="email"
                                placeholder="Enter your email"
                                className={styles.emailInput}
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); setStatus('idle') }}
                                onKeyDown={(e) => e.key === 'Enter' && handleSubscribe()}
                                disabled={status === 'loading'}
                            />
                            <button
                                className={styles.subscribeBtn}
                                onClick={handleSubscribe}
                                disabled={status === 'loading'}
                            >
                                {status === 'loading' ? 'Subscribing…' : 'Subscribe'}
                            </button>
                        </div>
                    )}
                    {status === 'error' && (
                        <p className={styles.errorMsg}>{message}</p>
                    )}
                </section>
            </div>
        </div>
    )
}
