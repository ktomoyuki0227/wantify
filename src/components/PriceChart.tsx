"use client"

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  CartesianGrid,
  Dot,
} from "recharts"

interface HistoryPoint {
  source_id: string
  price: number
  checked_at: string
}

interface PriceChartProps {
  history: HistoryPoint[]
  targetPrice: number | null
  currentPrice?: number | null
  mini?: boolean
}

interface ChartEntry {
  date: string
  price: number
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

function formatPrice(value: number) {
  return `¥${value.toLocaleString()}`
}

// 決定論的なダミー価格履歴（サイン波で自然な変動を再現）
function generateDemoHistory(basePrice: number): HistoryPoint[] {
  const now = new Date()
  return Array.from({ length: 14 }, (_, i) => {
    const date = new Date(now)
    date.setDate(date.getDate() - (13 - i))
    const factor = 1 + Math.sin(i * 1.1) * 0.06 + Math.cos(i * 0.7) * 0.03
    return {
      source_id: "demo",
      price: Math.round((basePrice * factor) / 100) * 100,
      checked_at: date.toISOString(),
    }
  })
}

// カスタムTooltip
function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: { value: number }[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-[#ebebeb] rounded-md px-3 py-2 text-xs shadow-sm">
      <p className="text-[#b8b7b3] mb-0.5">{label}</p>
      <p className="font-semibold text-[#111110]">{formatPrice(payload[0].value)}</p>
    </div>
  )
}

export default function PriceChart({ history, targetPrice, currentPrice, mini = false }: PriceChartProps) {
  const isDemo = history.length === 0
  const basePrice = currentPrice ?? 10000
  const displayHistory = isDemo ? generateDemoHistory(basePrice) : history

  // 日付ごとに最安値を集約
  const byDate = new Map<string, number>()
  for (const point of displayHistory) {
    const date = formatDate(point.checked_at)
    const existing = byDate.get(date)
    if (existing === undefined || point.price < existing) {
      byDate.set(date, point.price)
    }
  }

  const data: ChartEntry[] = Array.from(byDate.entries()).map(([date, price]) => ({ date, price }))

  const prices = data.map(d => d.price)
  const minPrice = Math.min(...prices)
  const maxPrice = Math.max(...prices)
  const padding = (maxPrice - minPrice) * 0.3 || basePrice * 0.05
  const yMin = Math.floor((minPrice - padding) / 100) * 100
  const yMax = Math.ceil((maxPrice + padding) / 100) * 100

  const chartHeight = mini ? 80 : 220

  return (
    <div className="w-full relative">
      <ResponsiveContainer width="100%" height={chartHeight}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#111110" stopOpacity={0.08} />
              <stop offset="100%" stopColor="#111110" stopOpacity={0} />
            </linearGradient>
          </defs>

          {!mini && (
            <CartesianGrid
              strokeDasharray="0"
              vertical={false}
              stroke="#ebebeb"
              strokeWidth={1}
            />
          )}

          {!mini && (
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "#b8b7b3" }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
          )}

          {!mini && (
            <YAxis
              domain={[yMin, yMax]}
              tickFormatter={v => `¥${(v / 1000).toFixed(0)}k`}
              tick={{ fontSize: 11, fill: "#b8b7b3" }}
              axisLine={false}
              tickLine={false}
              width={48}
            />
          )}

          {mini && (
            <YAxis
              domain={[yMin, yMax]}
              tickFormatter={v => `¥${Math.round(v / 1000)}k`}
              tick={{ fontSize: 9, fill: "#b8b7b3" }}
              axisLine={false}
              tickLine={false}
              width={32}
              tickCount={2}
            />
          )}

          {!isDemo && (
            <Tooltip content={<CustomTooltip />} />
          )}

          {targetPrice && (
            <ReferenceLine
              y={targetPrice}
              stroke="#111110"
              strokeDasharray="4 3"
              strokeOpacity={0.3}
              label={mini ? undefined : {
                value: `目標 ${formatPrice(targetPrice)}`,
                position: "insideTopRight",
                fontSize: 11,
                fill: "#878784",
                dy: -6,
              }}
            />
          )}

          <Area
            type="monotone"
            dataKey="price"
            stroke="#111110"
            strokeWidth={mini ? 1.5 : 2}
            strokeOpacity={isDemo ? 0.35 : 1}
            fill="url(#priceGrad)"
            fillOpacity={isDemo ? 0.5 : 1}
            dot={mini ? false : (props) => {
              const { cx, cy, index } = props
              if (index !== data.length - 1) return <g key={index} />
              return (
                <Dot
                  key={index}
                  cx={cx}
                  cy={cy}
                  r={3}
                  fill="#111110"
                  stroke="white"
                  strokeWidth={2}
                />
              )
            }}
            activeDot={mini ? false : { r: 4, fill: "#111110", strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>

      {/* デモラベル */}
      {isDemo && (
        <span className="absolute bottom-1 right-1 text-[10px] text-[#b8b7b3] bg-white/90 px-1.5 py-0.5 rounded border border-[#ebebeb]">
          デモデータ
        </span>
      )}
    </div>
  )
}
