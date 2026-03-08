import styles from './FeatureCard.module.css'

interface FeatureCardProps {
    icon: React.ReactNode
    title: string
    description: string
    accentColor?: string
}

export default function FeatureCard({ icon, title, description, accentColor = '#A3FF3F' }: FeatureCardProps) {
    return (
        <div className={styles.card}>
            <div className={styles.topBorder} style={{ background: accentColor }} />
            <div className={styles.iconWrap} style={{ background: `${accentColor}18`, color: accentColor }}>
                {icon}
            </div>
            <h3 className={styles.title}>{title}</h3>
            <p className={styles.desc}>{description}</p>
        </div>
    )
}
