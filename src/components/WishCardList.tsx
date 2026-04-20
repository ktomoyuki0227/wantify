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
        className="bg-white rounded-lg overflow-hidden transition-shadow duration-150 flex"
        style={{ boxShadow: "var(--shadow-card)" }}
        onMouseEnter={e => (e.currentTarget.style.boxShadow = "var(--shadow-hover)")}
        onMouseLeave={e => (e.currentTarget.style.boxShadow = "var(--shadow-card)")}
      >
        {/* 商品画像 */}
        <div className="relative w-24 flex-shrink-0 bg-[#f7f7f5]">
          {item.image_url ? (
            <Image
              src={item.image_url}
              alt={item.name}
              fill
              className="object-cover"
              sizes="96px"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-2xl text-[#c7c7c4]">
              🛍
            </div>
          )}
          {isAtTarget && (
            <span className="absolute top-1.5 left-1.5 bg-[#191919] text-white text-[9px] font-medium px-1.5 py-0.5 rounded leading-tight">
              目標以下
            </span>
          )}
        </div>

        {/* 商品情報 */}
        <div className="flex flex-col justify-between py-3 px-3 w-40 flex-shrink-0 border-r border-[#e9e9e7]">
          <p className="text-xs font-medium text-[#191919] line-clamp-3 leading-snug">
            {item.name}
          </p>

          <div className="mt-2">
            {currentPrice !== null ? (
              <p className="text-sm font-semibold text-[#191919]">
                ¥{currentPrice.toLocaleString()}
              </p>
            ) : (
              <p className="text-xs text-[#9b9a97]">取得中...</p>
            )}
            {lowestPrice !== null && lowestPrice < (currentPrice ?? Infinity) && (
              <p className="text-xs text-[#9b9a97]">
                最安 ¥{lowestPrice.toLocaleString()}
              </p>
            )}
            {item.target_price && (
              <p className="text-xs text-[#9b9a97] mt-0.5">
                目標 ¥{item.target_price.toLocaleString()}
              </p>
            )}
          </div>
        </div>

        {/* ミニグラフ */}
        <div className="flex-1 px-2 py-2 flex items-center min-w-0 max-w-xs">
          {loading ? (
            <div className="w-full h-20 flex items-center justify-center text-xs text-[#c7c7c4] animate-pulse">
              読み込み中...
            </div>
          ) : (
            <div className="w-full" onClick={e => e.preventDefault()}>
              <PriceChart
                history={history}
                targetPrice={item.target_price}
                currentPrice={currentPrice}
                mini
              />
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
