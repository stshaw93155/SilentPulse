import Link from 'next/link'
import styles from './PageHero.module.css'

interface PageHeroProps {
    badge?: string
    title: string
    titleAccent?: string
    subtitle: string
    cta?: string
    ctaHref?: string
    ctaSecondary?: string
    ctaSecondaryHref?: string
}

export default function PageHero({ badge, title, titleAccent, subtitle, cta, ctaHref = '/', ctaSecondary, ctaSecondaryHref }: PageHeroProps) {
    return (
        <section className={styles.hero}>
            <div className={styles.glow1} />
            <div className={styles.glow2} />
            <div className={styles.inner}>
                {badge && (
                    <div className={styles.badge}>{badge}</div>
                )}
                <h1 className={styles.title}>
                    {title}
                    {titleAccent && <span className={styles.accent}> {titleAccent}</span>}
                </h1>
                <p className={styles.subtitle}>{subtitle}</p>
                {(cta || ctaSecondary) && (
                    <div className={styles.ctaRow}>
                        {cta && (
                            <Link href={ctaHref} className={`btn btn-primary btn-lg ${styles.ctaBtn}`}>
                                {cta}
                            </Link>
                        )}
                        {ctaSecondary && ctaSecondaryHref && (
                            <Link href={ctaSecondaryHref} className={`btn btn-ghost btn-lg ${styles.ctaBtnSecondary}`}>
                                {ctaSecondary}
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </section>
    )
}
