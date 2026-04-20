"use client"

import Link from "next/link"
import Image from "next/image"
import { WishItem } from "@/types"

export default function WishCard({ item }: { item: WishItem }) {
  const sources = item.price_sources ?? []
  const prices = sources.map(s => s.current_price).filter((p): p is number => p !== null)
  const currentPrice = prices.length > 0 ? Math.min(...prices) : null
  const lowestPrices = sources.map(s => s.lowest_price).filter((p): p is number => p !== null)
  const lowestPrice = lowestPrices.length > 0 ? Math.min(...lowestPrices) : null

  const isAtTarget = currentPrice !== null && item.target_price !== null && currentPrice <= item.target_price

  return (
    <Link href={`/item/${item.id}`} className="block group">
      <article
        className="bg-white rounded-lg overflow-hidden"
        style={{ boxShadow: "var(--shadow-card)", transition: "box-shadow 0.15s ease" }}
        onMouseEnter={e => (e.currentTarget.style.boxShadow = "var(--shadow-hover)")}
        onMouseLeave={e => (e.currentTarget.style.boxShadow = "var(--shadow-card)")}
      >
        {/* Image */}
        <div className="relative aspect-square bg-[#f4f4f3]">
          {item.image_url ? (
            <Image
              src={item.image_url}
              alt={item.name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#b8b7b3] text-2xl">
              🛍
            </div>
          )}
          {isAtTarget && (
            <div className="absolute top-2.5 left-2.5">
              <span className="bg-[#111110] text-white text-[10px] font-medium px-2 py-0.5 rounded-sm tracking-wide">
                目標達成
              </span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-3.5">
          <p className="text-[13px] font-medium text-[#111110] leading-snug line-clamp-2 mb-3">
            {item.name}
          </p>

          <div className="flex items-end justify-between gap-2">
            <div>
              {currentPrice !== null ? (
                <p className="text-[15px] font-semibold text-[#111110] price">
                  ¥{currentPrice.toLocaleString()}
                </p>
              ) : (
                <p className="text-xs text-[#b8b7b3]">取得中...</p>
              )}
              {lowestPrice !== null && lowestPrice < (currentPrice ?? Infinity) && (
                <p className="text-[11px] text-[#878784] price mt-0.5">
                  最安 ¥{lowestPrice.toLocaleString()}
                </p>
              )}
            </div>
            {item.target_price !== null && (
              <p className="text-[11px] text-[#878784] price shrink-0">
                目標 ¥{item.target_price.toLocaleString()}
              </p>
            )}
          </div>

          {sources.length > 0 && (
            <div className="mt-2.5 flex gap-1 flex-wrap">
              {sources.map(s => (
                <span
                  key={s.id}
                  className="text-[10px] text-[#878784] bg-[#f4f4f3] px-1.5 py-0.5 rounded-sm"
                >
                  {s.source === "rakuten" ? "楽天" : s.source === "yahoo" ? "Yahoo" : "Amazon"}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>
    </Link>
  )
}
