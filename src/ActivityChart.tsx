
import { format } from 'date-fns'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { AnalyticsOverview } from './types'
import { EmptyState } from './components'

export default function ActivityChart({ data = [], emptyText = 'No click activity for this period.' }: { data?: AnalyticsOverview['activity']; emptyText?: string }) {
  if (!data || !data.length) {
    return <EmptyState title="Nothing to chart yet">{emptyText}</EmptyState>
  }

  const chartData = data.map((point) => ({
    ...point,
    label: format(new Date(point.date), 'MMM d')
  }))

  return (
    <div className="chart-wrap" role="img" aria-label={`Click activity chart. ${data.length} data points.`}>
      <div className="chart-accessible">
        {chartData.map((point) => `${point.label}: ${point.clicks} clicks`).join('; ')}
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.19} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} minTickGap={26} />
          <YAxis axisLine={false} tickLine={false} allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
          <Tooltip contentStyle={{ background: 'var(--surface)', borderColor: 'var(--border)', borderRadius: 9, color: 'var(--text)' }} />
          <Area type="monotone" dataKey="clicks" name="Clicks" stroke="var(--accent)" strokeWidth={2} fill="url(#activityFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
