"use client"

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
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

// 決定論的なダミー価格履歴を生成（サイン波で自然な変動を再現）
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

  const data: ChartEntry[] = Array.from(byDate.entries()).map(([date, price]) => ({
    date,
    price,
  }))

  const prices = data.map(d => d.price)
  const minPrice = Math.min(...prices)
  const maxPrice = Math.max(...prices)
  const yMin = Math.floor(minPrice * 0.93 / 100) * 100
  const yMax = Math.ceil(maxPrice * 1.05 / 100) * 100

  return (
    <div className="w-full relative">
      <ResponsiveContainer width="100%" height={mini ? 96 : 200}>
        <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          {!mini && (
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "#9b9a97" }}
              axisLine={false}
              tickLine={false}
            />
          )}
          {!mini && (
            <YAxis
              domain={[yMin, yMax]}
              tickFormatter={v => `¥${(v / 1000).toFixed(0)}k`}
              tick={{ fontSize: 11, fill: "#9b9a97" }}
              axisLine={false}
              tickLine={false}
              width={48}
            />
          )}
          {mini && <YAxis domain={[yMin, yMax]} hide />}

          {!isDemo && (
            <Tooltip
              formatter={(value) => [formatPrice(Number(value ?? 0)), "価格"]}
              contentStyle={{
                fontSize: 12,
                borderRadius: 6,
                border: "1px solid #e9e9e7",
                boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                color: "#191919",
              }}
            />
          )}

          {targetPrice && (
            <ReferenceLine
              y={targetPrice}
              stroke="#191919"
              strokeDasharray="4 2"
              strokeOpacity={0.4}
              label={mini ? undefined : {
                value: `目標 ${formatPrice(targetPrice)}`,
                position: "insideTopRight",
                fontSize: 11,
                fill: "#787774",
              }}
            />
          )}

          <Bar dataKey="price" radius={[3, 3, 0, 0]} maxBarSize={mini ? 20 : 36}>
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={
                  targetPrice && entry.price <= targetPrice
                    ? "#191919"
                    : "#d4d4d0"
                }
                fillOpacity={isDemo ? 0.5 : 1}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* デモラベル */}
      {isDemo && (
        <span className="absolute bottom-1 right-1 text-[10px] text-[#9b9a97] bg-white/80 px-1.5 py-0.5 rounded border border-[#e9e9e7]">
          デモデータ
        </span>
      )}
    </div>
  )
}
