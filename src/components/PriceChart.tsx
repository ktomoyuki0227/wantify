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

export default function PriceChart({ history, targetPrice, mini = false }: PriceChartProps) {
  if (history.length === 0) {
    return (
      <div className={`flex items-center justify-center text-[#6a6a6a] ${mini ? "h-16 text-xs" : "h-40 text-sm"}`}>
        {mini ? "履歴なし" : "価格履歴がまだありません。次回の自動チェック後に表示されます。"}
      </div>
    )
  }

  // 日付ごとに最安値を集約
  const byDate = new Map<string, number>()
  for (const point of history) {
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
  // Y軸に少し余裕を持たせる
  const yMin = Math.floor(minPrice * 0.95 / 100) * 100
  const yMax = Math.ceil(maxPrice * 1.05 / 100) * 100

  return (
    <div className="w-full">
      <ResponsiveContainer width="100%" height={mini ? 96 : 200}>
        <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          {!mini && (
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "#6a6a6a" }}
              axisLine={false}
              tickLine={false}
            />
          )}
          {!mini && (
            <YAxis
              domain={[yMin, yMax]}
              tickFormatter={v => `¥${(v / 1000).toFixed(0)}k`}
              tick={{ fontSize: 11, fill: "#6a6a6a" }}
              axisLine={false}
              tickLine={false}
              width={48}
            />
          )}
          {mini && (
            <YAxis domain={[yMin, yMax]} hide />
          )}
          <Tooltip
            formatter={(value) => [formatPrice(Number(value ?? 0)), "価格"]}
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: "1px solid #f2f2f2",
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            }}
          />
          {targetPrice && (
            <ReferenceLine
              y={targetPrice}
              stroke="#ff385c"
              strokeDasharray="4 2"
              label={mini ? undefined : {
                value: `目標 ${formatPrice(targetPrice)}`,
                position: "insideTopRight",
                fontSize: 11,
                fill: "#ff385c",
              }}
            />
          )}
          <Bar dataKey="price" radius={[3, 3, 0, 0]} maxBarSize={mini ? 20 : 40}>
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={
                  targetPrice && entry.price <= targetPrice
                    ? "#ff385c"
                    : "#222222"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
