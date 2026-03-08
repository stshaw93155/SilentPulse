'use client'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import styles from './MRRChart.module.css'

interface DataPoint { date: string; count: number }

interface MRRChartProps {
    data: DataPoint[]
    title?: string
    color?: string
    dataKey?: string
    dataLabel?: string
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string }>; label?: string }) {
    if (!active || !payload?.length) return null
    return (
        <div className={styles.tooltip}>
            <div className={styles.tooltipLabel}>{label?.slice(5)}</div>
            <div className={styles.tooltipVal}>{payload[0].name}: <strong>{payload[0].value}</strong></div>
        </div>
    )
}

export function MRRChart({ data, title = 'MRR Growth', color = '#16a34a', dataKey = 'count', dataLabel = 'Signups' }: MRRChartProps) {
    const gradientId = `grad-${dataKey}`
    return (
        <div className={styles.card}>
            <div className={styles.header}>
                <span className={styles.title}>{title}</span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <defs>
                        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={color} stopOpacity={0.15} />
                            <stop offset="95%" stopColor={color} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" vertical={false} />
                    <XAxis
                        dataKey="date"
                        tick={{ fontSize: 10, fill: 'var(--text-muted)', fontFamily: 'Inter' }}
                        tickFormatter={v => v?.slice(5)}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        tick={{ fontSize: 10, fill: 'var(--text-muted)', fontFamily: 'Inter' }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Area
                        type="monotone"
                        dataKey={dataKey}
                        name={dataLabel}
                        stroke={color}
                        strokeWidth={2.5}
                        fill={`url(#${gradientId})`}
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 0, fill: color }}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    )
}
