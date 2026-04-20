"use client"

import { useState } from "react"
import Link from "next/link"
import WishCard from "@/components/WishCard"
import WishCardList from "@/components/WishCardList"
import { WishItem } from "@/types"

type ViewMode = "grid" | "list"

export default function WishListView({ items }: { items: WishItem[] }) {
  const [view, setView] = useState<ViewMode>("grid")

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-6">
        <span className="text-[11px] font-medium tracking-widest uppercase text-[#878784]">
          {items.length} items
        </span>

        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="flex items-center border border-[#ebebeb] rounded-md overflow-hidden">
            <button
              onClick={() => setView("grid")}
              aria-label="グリッド表示"
              className={`px-3 py-1.5 flex items-center transition-colors ${
                view === "grid" ? "bg-[#111110] text-white" : "text-[#878784] hover:bg-[#f4f4f3]"
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="0.5" y="0.5" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
                <rect x="8" y="0.5" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
                <rect x="0.5" y="8" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
                <rect x="8" y="8" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
            <button
              onClick={() => setView("list")}
              aria-label="リスト表示"
              className={`px-3 py-1.5 flex items-center border-l border-[#ebebeb] transition-colors ${
                view === "list" ? "bg-[#111110] text-white" : "text-[#878784] hover:bg-[#f4f4f3]"
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="0.5" y="1.5" width="13" height="3" rx="1" stroke="currentColor" strokeWidth="1.2" />
                <rect x="0.5" y="7.5" width="13" height="3" rx="1" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
          </div>

          <Link
            href="/add"
            className="text-xs font-medium bg-[#111110] text-white px-4 py-2 rounded-md hover:bg-[#333332] transition-colors"
          >
            + 追加
          </Link>
        </div>
      </div>

      {/* Grid view */}
      {view === "grid" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map(item => (
            <WishCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* List view */}
      {view === "list" && (
        <div className="flex flex-col divide-y divide-[#ebebeb] border border-[#ebebeb] rounded-lg overflow-hidden">
          {items.map(item => (
            <WishCardList key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
