"use client"

import { useState } from "react"
import Link from "next/link"
import WishCard from "@/components/WishCard"
import WishCardList from "@/components/WishCardList"
import { WishItem } from "@/types"

type ViewMode = "grid" | "list"

function GridIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1" y="1" width="5.5" height="5.5" rx="1" fill={active ? "#191919" : "#c7c7c4"} />
      <rect x="9.5" y="1" width="5.5" height="5.5" rx="1" fill={active ? "#191919" : "#c7c7c4"} />
      <rect x="1" y="9.5" width="5.5" height="5.5" rx="1" fill={active ? "#191919" : "#c7c7c4"} />
      <rect x="9.5" y="9.5" width="5.5" height="5.5" rx="1" fill={active ? "#191919" : "#c7c7c4"} />
    </svg>
  )
}

function ListIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1" y="2" width="14" height="3.5" rx="1" fill={active ? "#191919" : "#c7c7c4"} />
      <rect x="1" y="8" width="14" height="3.5" rx="1" fill={active ? "#191919" : "#c7c7c4"} />
    </svg>
  )
}

interface WishListViewProps {
  items: WishItem[]
}

export default function WishListView({ items }: WishListViewProps) {
  const [view, setView] = useState<ViewMode>("grid")

  return (
    <div>
      {/* ヘッダー */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-sm font-medium text-[#787774]">
          {items.length}件
        </h2>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setView("grid")}
            className={`p-1.5 rounded transition-colors ${
              view === "grid" ? "bg-[#f7f7f5]" : "hover:bg-[#f7f7f5]"
            }`}
            aria-label="グリッド表示"
          >
            <GridIcon active={view === "grid"} />
          </button>
          <button
            onClick={() => setView("list")}
            className={`p-1.5 rounded transition-colors ${
              view === "list" ? "bg-[#f7f7f5]" : "hover:bg-[#f7f7f5]"
            }`}
            aria-label="リスト表示"
          >
            <ListIcon active={view === "list"} />
          </button>

          <Link
            href="/add"
            className="ml-2 bg-[#191919] text-white text-xs font-medium px-3 py-1.5 rounded-md hover:bg-[#37352f] transition-colors"
            style={{ display: "flex", alignItems: "center" }}
          >
            + 追加
          </Link>
        </div>
      </div>

      {/* グリッド */}
      {view === "grid" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {items.map(item => (
            <WishCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* リスト */}
      {view === "list" && (
        <div className="flex flex-col gap-2">
          {items.map(item => (
            <WishCardList key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
