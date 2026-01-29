'use client'

import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'

interface UptimeGaugeProps {
    value: number
}

export function UptimeGauge({ value }: UptimeGaugeProps) {
    // Determine color based on uptime
    let color = '#22c55e' // Green
    if (value < 95) color = '#ef4444' // Red
    else if (value < 99) color = '#eab308' // Yellow

    const data = [
        { name: 'Uptime', value: value },
        { name: 'Downtime', value: 100 - value },
    ]

    return (
        <div style={{ position: 'relative', width: '100%', height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={data}
                        cx="50%"
                        cy="70%"
                        startAngle={180}
                        endAngle={0}
                        innerRadius="60%"
                        outerRadius="80%"
                        paddingAngle={0}
                        dataKey="value"
                    >
                        <Cell key="uptime" fill={color} stroke="none" />
                        <Cell key="rest" fill="#f1f5f9" stroke="none" />
                    </Pie>
                </PieChart>
            </ResponsiveContainer>
            <div
                style={{
                    position: 'absolute',
                    top: '65%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    textAlign: 'center',
                }}
            >
                <div style={{ fontSize: '2rem', fontWeight: 700, color: '#0f172a' }}>
                    {value}%
                </div>
                <div style={{ fontSize: '0.875rem', color: '#64748b' }}>Uptime</div>
            </div>
        </div>
    )
}
