import Link from 'next/link'
import { ArrowLeft, Calendar, User, Clock, ArrowRight } from 'lucide-react'
import styles from './blog.module.css'
import { blogPosts } from '@/lib/blogPosts'

export const metadata = {
    title: 'Blog | BrokFinder',
    description: 'Latest articles, guides, and updates from the BrokFinder team',
}

export default function BlogPage() {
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
                    <h1>The BrokFinder <span>Blog</span></h1>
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
                    <div className={styles.newsletter}>
                        <input
                            type="email"
                            placeholder="Enter your email"
                            className={styles.emailInput}
                        />
                        <button className={styles.subscribeBtn}>Subscribe</button>
                    </div>
                </section>
            </div>
        </div>
    )
}
