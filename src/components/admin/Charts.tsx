/** Thin Recharts wrappers with one consistent style and a text alternative for each chart. */
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PALETTE } from '@/constants/chart'
import { compact, inr } from '@/utils/format'


type Row = { [key: string]: string | number }

const axis = { tick: { fontSize: 11, fill: '#64748B' }, tickLine: false, axisLine: false }
const tip = { contentStyle: { borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 } }
const fmt = (money?: boolean) => (v: unknown) => (money ? inr(Number(v)) : Number(v).toLocaleString('en-IN'))

interface SeriesProps {
  data: Row[]
  dataKey: string
  name: string
  color?: string
  money?: boolean
  type?: 'area' | 'line' | 'bar'
  height?: number
}

export function TrendChart({ data, dataKey, name, color = PALETTE[0], money, type = 'area', height = 230 }: SeriesProps) {
  const summary = `${name}: ${data.map((d) => `${d.label} ${d[dataKey]}`).join(', ')}`
  const common = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
      <XAxis dataKey="label" {...axis} minTickGap={18} />
      <YAxis {...axis} width={44} allowDecimals={false} tickFormatter={(v: number) => compact(v)} />
      <Tooltip {...tip} formatter={fmt(money)} />
    </>
  )
  return (
    <div role="img" aria-label={summary} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {type === 'bar' ? (
          <BarChart data={data}>
            {common}
            <Bar dataKey={dataKey} name={name} fill={color} radius={[6, 6, 0, 0]} maxBarSize={36} />
          </BarChart>
        ) : type === 'line' ? (
          <LineChart data={data}>
            {common}
            <Line dataKey={dataKey} name={name} stroke={color} strokeWidth={2.5} dot={false} type="monotone" />
          </LineChart>
        ) : (
          <AreaChart data={data}>
            <defs>
              <linearGradient id={`fill-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={color} stopOpacity={0.3} />
                <stop offset="1" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            {common}
            <Area dataKey={dataKey} name={name} stroke={color} strokeWidth={2.5} fill={`url(#fill-${dataKey})`} type="monotone" />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}

export function DonutChart({ data, money, label }: { data: { name: string; value: number }[]; money?: boolean; label: string }) {
  if (!data.some((d) => d.value)) return <p className="py-12 text-center text-sm text-muted">No data in this period.</p>
  const total = data.reduce((s, d) => s + d.value, 0)
  return (
    <div className="@container">
    <div className="flex flex-col items-center gap-3 @md:flex-row" role="img" aria-label={`${label}: ${data.map((d) => `${d.name} ${d.value}`).join(', ')}`}>
      <div className="h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={2}>
              {data.map((d, i) => (
                <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip {...tip} formatter={fmt(money)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full min-w-0 space-y-1 text-xs">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="flex-1 truncate">{d.name}</span>
            <strong>{money ? inr(d.value) : d.value}</strong>
            <span className="w-9 text-right text-muted">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
    </div>
  )
}

/** Horizontal ranking bars drawn in HTML so long product names stay readable. */
export function RankBars({ data, money }: { data: { name: string; value: number }[]; money?: boolean }) {
  if (!data.length) return <p className="py-12 text-center text-sm text-muted">No data in this period.</p>
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <ul className="space-y-2.5">
      {data.map((d, i) => (
        <li key={d.name} className="text-xs">
          <div className="mb-1 flex justify-between gap-2">
            <span className="truncate font-semibold">{d.name}</span>
            <span className="shrink-0 text-muted">{money ? inr(d.value) : d.value}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(d.value / max) * 100}%`, background: PALETTE[i % PALETTE.length] }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
