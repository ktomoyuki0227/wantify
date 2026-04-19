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

  const isAtTarget = currentPrice !== null && item.target_price !== null && currentPrice <= item.target_price

  return (
    <Link href={`/item/${item.id}`} className="block group">
      <div
        className="bg-white rounded-lg overflow-hidden transition-shadow duration-150"
        style={{ boxShadow: "var(--shadow-card)" }}
        onMouseEnter={e => (e.currentTarget.style.boxShadow = "var(--shadow-hover)")}
        onMouseLeave={e => (e.currentTarget.style.boxShadow = "var(--shadow-card)")}
      >
        {/* 商品画像 */}
        <div className="relative aspect-[4/3] bg-[#f7f7f5]">
          {item.image_url ? (
            <Image
              src={item.image_url}
              alt={item.name}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl text-[#c7c7c4]">
              🛍
            </div>
          )}

          {isAtTarget && (
            <span className="absolute top-2 left-2 bg-[#191919] text-white text-[10px] font-medium px-2 py-0.5 rounded">
              目標価格以下
            </span>
          )}
        </div>

        {/* 商品情報 */}
        <div className="p-3">
          <p className="text-sm font-medium text-[#191919] line-clamp-2 leading-snug mb-2">
            {item.name}
          </p>

          <div className="flex items-end justify-between">
            <div>
              {currentPrice !== null ? (
                <p className="text-sm font-semibold text-[#191919]">
                  ¥{currentPrice.toLocaleString()}
                </p>
              ) : (
                <p className="text-xs text-[#9b9a97]">価格取得中...</p>
              )}
              {lowestPrice !== null && lowestPrice < (currentPrice ?? Infinity) && (
                <p className="text-xs text-[#9b9a97]">
                  最安値 ¥{lowestPrice.toLocaleString()}
                </p>
              )}
            </div>

            {item.target_price && (
              <p className="text-xs text-[#9b9a97]">
                目標 ¥{item.target_price.toLocaleString()}
              </p>
            )}
          </div>

          {sources.length > 0 && (
            <div className="mt-2 flex gap-1 flex-wrap">
              {sources.map(s => (
                <span
                  key={s.id}
                  className="text-[10px] bg-[#f7f7f5] text-[#787774] px-1.5 py-0.5 rounded border border-[#e9e9e7]"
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
