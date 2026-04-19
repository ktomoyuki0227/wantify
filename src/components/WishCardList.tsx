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

interface WishCardListProps {
  item: WishItem
}

export default function WishCardList({ item }: WishCardListProps) {
  const [history, setHistory] = useState<HistoryPoint[]>([])
  const [loading, setLoading] = useState(true)

  const sources = item.price_sources ?? []
  const currentPrice = sources.length > 0
    ? Math.min(...sources.map(s => s.current_price ?? Infinity).filter(p => p !== Infinity))
    : null
  const lowestPrice = sources.length > 0
    ? Math.min(...sources.map(s => s.lowest_price ?? Infinity).filter(p => p !== Infinity))
    : null

  const isAtTarget =
    currentPrice !== null &&
    item.target_price !== null &&
    currentPrice <= item.target_price

  useEffect(() => {
    fetch(`/api/items/${item.id}/history`)
      .then(res => res.ok ? res.json() : { history: [] })
      .then(data => setHistory(data.history ?? []))
      .catch(() => setHistory([]))
      .finally(() => setLoading(false))
  }, [item.id])

  return (
    <Link href={`/item/${item.id}`} className="block group">
      <div
        className="bg-white rounded-[20px] overflow-hidden transition-shadow duration-200 flex"
        style={{ boxShadow: "var(--shadow-card)" }}
        onMouseEnter={e => (e.currentTarget.style.boxShadow = "var(--shadow-hover)")}
        onMouseLeave={e => (e.currentTarget.style.boxShadow = "var(--shadow-card)")}
      >
        {/* 商品画像（正方形） */}
        <div className="relative w-28 flex-shrink-0 bg-[#f2f2f2]">
          {item.image_url ? (
            <Image
              src={item.image_url}
              alt={item.name}
              fill
              className="object-cover"
              sizes="112px"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl text-[#c1c1c1]">
              🛍
            </div>
          )}
          {isAtTarget && (
            <span className="absolute top-2 left-2 bg-[#ff385c] text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full leading-tight">
              目標以下
            </span>
          )}
        </div>

        {/* 左カラム：商品情報 */}
        <div className="flex flex-col justify-between p-4 w-44 flex-shrink-0 border-r border-[#f2f2f2]">
          <p className="text-sm font-semibold text-[#222222] line-clamp-3 leading-snug">
            {item.name}
          </p>

          <div className="mt-2">
            {currentPrice !== null ? (
              <p className={`text-base font-bold ${isAtTarget ? "text-[#ff385c]" : "text-[#222222]"}`}>
                ¥{currentPrice.toLocaleString()}
              </p>
            ) : (
              <p className="text-sm text-[#6a6a6a]">取得中...</p>
            )}
            {lowestPrice !== null && lowestPrice < (currentPrice ?? Infinity) && (
              <p className="text-xs text-[#6a6a6a]">
                最安 ¥{lowestPrice.toLocaleString()}
              </p>
            )}
            {item.target_price && (
              <p className="text-xs text-[#6a6a6a] mt-0.5">
                目標 ¥{item.target_price.toLocaleString()}
              </p>
            )}
          </div>
        </div>

        {/* 右カラム：ミニグラフ */}
        <div className="flex-1 px-3 py-3 flex items-center min-w-0">
          {loading ? (
            <div className="w-full h-24 flex items-center justify-center text-xs text-[#c1c1c1] animate-pulse">
              読み込み中...
            </div>
          ) : (
            <div className="w-full" onClick={e => e.preventDefault()}>
              <PriceChart history={history} targetPrice={item.target_price} mini />
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
