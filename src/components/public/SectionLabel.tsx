interface SectionLabelProps {
    text: string
    color?: 'green' | 'purple' | 'orange' | 'red' | 'blue'
}

const colorMap = {
    green: '#A3FF3F',
    purple: '#8B5CF6',
    orange: '#fb923c',
    red: '#f87171',
    blue: '#60a5fa',
}

export default function SectionLabel({ text, color = 'green' }: SectionLabelProps) {
    return (
        <p style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            letterSpacing: '0.1em',
            textTransform: 'uppercase' as const,
            color: colorMap[color],
            marginBottom: '10px',
        }}>
            {text}
        </p>
    )
}
