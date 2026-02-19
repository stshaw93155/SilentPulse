import Link from 'next/link'
import { ArrowLeft, Calendar, User, Clock, Share2 } from 'lucide-react'
import { notFound } from 'next/navigation'
import { blogPosts } from '@/lib/blogPosts'
import styles from './blog-post.module.css'

export async function generateStaticParams() {
    return blogPosts.map((post) => ({
        slug: post.slug,
    }))
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
    const post = blogPosts.find(p => p.slug === params.slug)

    if (!post) {
        return {
            title: 'Post Not Found'
        }
    }

    return {
        title: `${post.title} | SilentPulse Blog`,
        description: post.excerpt,
    }
}

export default function BlogPost({ params }: { params: { slug: string } }) {
    const post = blogPosts.find(p => p.slug === params.slug)

    if (!post) {
        notFound()
    }

    return (
        <div className={styles.page}>
            <div className={styles.bgOrb1}></div>
            <div className={styles.bgOrb2}></div>
            <div className={styles.container}>
                <Link href="/blog" className={styles.backLink}>
                    <ArrowLeft size={16} />
                    Back to Blog
                </Link>

                <article className={styles.article}>
                    <header className={styles.header}>
                        <div className={styles.category}>{post.category}</div>
                        <h1 className={styles.title}>{post.title}</h1>
                        <div className={styles.meta}>
                            <div className={styles.metaItem}>
                                <User size={16} />
                                {post.author}
                            </div>
                            <div className={styles.metaItem}>
                                <Calendar size={16} />
                                {post.date}
                            </div>
                            <div className={styles.metaItem}>
                                <Clock size={16} />
                                {post.readTime}
                            </div>
                        </div>
                    </header>

                    <div
                        className={styles.content}
                        dangerouslySetInnerHTML={{ __html: post!.content }}
                    />

                    <div className={styles.cta}>
                        <h3>Start Monitoring Your Website Today</h3>
                        <p>Get instant alerts when your website goes down. Try SilentPulse free for 14 days.</p>
                        <Link href="/signup" className={styles.ctaButton}>
                            Start Free Trial
                        </Link>
                    </div>
                </article>

                <aside className={styles.sidebar}>
                    <div className={styles.share}>
                        <h4>Share this article</h4>
                        <button className={styles.shareBtn}>
                            <Share2 size={18} />
                            Share
                        </button>
                    </div>

                    <div className={styles.relatedPosts}>
                        <h4>Related Articles</h4>
                        {blogPosts
                            .filter(p => p.slug !== post.slug && p.category === post.category)
                            .slice(0, 3)
                            .map(related => (
                                <Link key={related.id} href={`/blog/${related.slug}`} className={styles.relatedPost}>
                                    <div className={styles.relatedCategory}>{related.category}</div>
                                    <h5>{related.title}</h5>
                                    <p className={styles.relatedTime}>{related.readTime}</p>
                                </Link>
                            ))}
                    </div>
                </aside>
            </div>
        </div>
    )
}
