"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { WishItem } from "@/types"
import PriceChart from "@/components/PriceChart"

interface HistoryPoint {
  source_id: string
  price: number
  checked_at: string
}

export default function WishCardList({ item }: { item: WishItem }) {
  const [history, setHistory] = useState<HistoryPoint[]>([])
  const [loading, setLoading] = useState(true)

  const sources = item.price_sources ?? []
  const prices = sources.map(s => s.current_price).filter((p): p is number => p !== null)
  const currentPrice = prices.length > 0 ? Math.min(...prices) : null
  const lowestPrices = sources.map(s => s.lowest_price).filter((p): p is number => p !== null)
  const lowestPrice = lowestPrices.length > 0 ? Math.min(...lowestPrices) : null
  const isAtTarget = currentPrice !== null && item.target_price !== null && currentPrice <= item.target_price

  useEffect(() => {
    fetch(`/api/items/${item.id}/history`)
      .then(r => r.ok ? r.json() : { history: [] })
      .then(d => setHistory(d.history ?? []))
      .catch(() => setHistory([]))
      .finally(() => setLoading(false))
  }, [item.id])

  return (
    <Link href={`/item/${item.id}`} className="flex group bg-white hover:bg-[#fafaf9] transition-colors">
      {/* Image */}
      <div className="relative w-20 flex-shrink-0 bg-[#f4f4f3] self-stretch">
        {item.image_url ? (
          <Image src={item.image_url} alt={item.name} fill className="object-cover" sizes="80px" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xl text-[#b8b7b3]">🛍</div>
        )}
      </div>

      {/* Name + price */}
      <div className="w-52 flex-shrink-0 flex flex-col justify-center px-4 py-3 border-r border-[#ebebeb]">
        <p className="text-[13px] font-medium text-[#111110] leading-snug line-clamp-2 mb-2">
          {item.name}
        </p>
        <div className="space-y-0.5">
          {currentPrice !== null ? (
            <p className="text-sm font-semibold text-[#111110] price">
              ¥{currentPrice.toLocaleString()}
            </p>
          ) : (
            <p className="text-xs text-[#b8b7b3]">取得中...</p>
          )}
          {lowestPrice !== null && lowestPrice < (currentPrice ?? Infinity) && (
            <p className="text-[11px] text-[#878784] price">最安 ¥{lowestPrice.toLocaleString()}</p>
          )}
          {item.target_price !== null && (
            <p className={`text-[11px] price ${isAtTarget ? "font-semibold text-[#111110]" : "text-[#878784]"}`}>
              目標 ¥{item.target_price.toLocaleString()}
              {isAtTarget && " ✓"}
            </p>
          )}
        </div>
      </div>

      {/* Mini chart */}
      <div className="flex-1 flex items-center px-4 min-w-0 max-w-sm">
        {loading ? (
          <div className="w-full h-14 animate-pulse rounded bg-[#f4f4f3]" />
        ) : (
          <div className="w-full" onClick={e => e.preventDefault()}>
            <PriceChart history={history} targetPrice={item.target_price} currentPrice={currentPrice} mini />
          </div>
        )}
      </div>
    </Link>
  )
}
