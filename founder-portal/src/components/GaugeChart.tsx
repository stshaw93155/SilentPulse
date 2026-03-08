'use client'
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts'
import styles from './GaugeChart.module.css'

interface GaugeChartProps {
    value: number       // 0-100
    workersOnline: number
    workersTotal: number
    queueBacklog: number
}

export function GaugeChart({ value, workersOnline, workersTotal, queueBacklog }: GaugeChartProps) {
    const color = value >= 90 ? '#16a34a' : value >= 70 ? '#d97706' : '#dc2626'
    const data = [{ value, fill: color }]

    return (
        <div className={styles.card}>
            <div className={styles.header}>
                <span className={styles.title}>System Health</span>
            </div>
            <div className={styles.gaugeWrapper}>
                <ResponsiveContainer width="100%" height={160}>
                    <RadialBarChart
                        cx="50%"
                        cy="80%"
                        innerRadius="65%"
                        outerRadius="100%"
                        startAngle={180}
                        endAngle={0}
                        barSize={16}
                        data={data}
                    >
                        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                        <RadialBar
                            background={{ fill: '#f3f4f6' }}
                            dataKey="value"
                            angleAxisId={0}
                            cornerRadius={8}
                        />
                    </RadialBarChart>
                </ResponsiveContainer>
                <div className={styles.center}>
                    <div className={styles.pct} style={{ color }}>{value}%</div>
                    <div className={styles.pctLabel}>Healthy</div>
                </div>
            </div>
            <div className={styles.stats}>
                <div className={styles.stat}>
                    <div className={styles.statVal} style={{ color: workersOnline === workersTotal ? 'var(--green)' : 'var(--red)' }}>
                        {workersOnline}/{workersTotal}
                    </div>
                    <div className={styles.statLabel}>Workers Online</div>
                </div>
                <div className={styles.statDivider} />
                <div className={styles.stat}>
                    <div className={styles.statVal} style={{ color: queueBacklog > 100 ? 'var(--red)' : queueBacklog > 20 ? 'var(--amber)' : 'var(--green)' }}>
                        {queueBacklog.toLocaleString()}
                    </div>
                    <div className={styles.statLabel}>Queue Backlog</div>
                </div>
            </div>
        </div>
    )
}
