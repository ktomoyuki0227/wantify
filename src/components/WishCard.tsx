"use client"

import Link from "next/link"
import Image from "next/image"
import { WishItem } from "@/types"

interface WishCardProps {
  item: WishItem
}

export default function WishCard({ item }: WishCardProps) {
  const sources = item.price_sources ?? []
  const currentPrice = sources.length > 0
    ? Math.min(...sources.map(s => s.current_price ?? Infinity).filter(p => p !== Infinity))
    : null
  const lowestPrice = sources.length > 0
    ? Math.min(...sources.map(s => s.lowest_price ?? Infinity).filter(p => p !== Infinity))
    : null

  const isPriceDrop = currentPrice !== null && item.target_price !== null && currentPrice <= item.target_price

  return (
    <Link href={`/item/${item.id}`} className="block group">
      <div
        className="bg-white rounded-[20px] overflow-hidden transition-shadow duration-200"
        style={{ boxShadow: "var(--shadow-card)" }}
        onMouseEnter={e => (e.currentTarget.style.boxShadow = "var(--shadow-hover)")}
        onMouseLeave={e => (e.currentTarget.style.boxShadow = "var(--shadow-card)")}
      >
        {/* 商品画像 */}
        <div className="relative aspect-[4/3] bg-[#f2f2f2]">
          {item.image_url ? (
            <Image
              src={item.image_url}
              alt={item.name}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-4xl text-[#c1c1c1]">
              🛍
            </div>
          )}

          {/* 価格下落バッジ */}
          {isPriceDrop && (
            <span className="absolute top-3 left-3 bg-[#ff385c] text-white text-xs font-semibold px-2 py-1 rounded-[14px]">
              目標価格以下!
            </span>
          )}
        </div>

        {/* 商品情報 */}
        <div className="p-4">
          <p className="text-sm font-semibold text-[#222222] line-clamp-2 leading-snug mb-2">
            {item.name}
          </p>

          <div className="flex items-end justify-between">
            <div>
              {currentPrice !== null ? (
                <p className="text-base font-bold text-[#222222]">
                  ¥{currentPrice.toLocaleString()}
                </p>
              ) : (
                <p className="text-sm text-[#6a6a6a]">価格取得中...</p>
              )}
              {lowestPrice !== null && lowestPrice < (currentPrice ?? Infinity) && (
                <p className="text-xs text-[#6a6a6a]">
                  最安値 ¥{lowestPrice.toLocaleString()}
                </p>
              )}
            </div>

            {item.target_price && (
              <p className="text-xs text-[#6a6a6a]">
                目標 ¥{item.target_price.toLocaleString()}
              </p>
            )}
          </div>

          {/* 追跡中のサイト */}
          {sources.length > 0 && (
            <div className="mt-2 flex gap-1 flex-wrap">
              {sources.map(s => (
                <span
                  key={s.id}
                  className="text-xs bg-[#f2f2f2] text-[#6a6a6a] px-2 py-0.5 rounded-full"
                >
                  {s.source === "rakuten" ? "楽天" : s.source === "yahoo" ? "Yahoo" : "Amazon"}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
