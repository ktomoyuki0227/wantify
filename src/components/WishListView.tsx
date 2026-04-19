"use client"

import { useState } from "react"
import Link from "next/link"
import WishCard from "@/components/WishCard"
import WishCardList from "@/components/WishCardList"
import { WishItem } from "@/types"

type ViewMode = "grid" | "list"

interface WishListViewProps {
  items: WishItem[]
}

function GridIcon({ active }: { active: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect x="1" y="1" width="6" height="6" rx="1.5" fill={active ? "#222222" : "#c1c1c1"} />
      <rect x="11" y="1" width="6" height="6" rx="1.5" fill={active ? "#222222" : "#c1c1c1"} />
      <rect x="1" y="11" width="6" height="6" rx="1.5" fill={active ? "#222222" : "#c1c1c1"} />
      <rect x="11" y="11" width="6" height="6" rx="1.5" fill={active ? "#222222" : "#c1c1c1"} />
    </svg>
  )
}

function ListIcon({ active }: { active: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect x="1" y="2" width="16" height="4" rx="1.5" fill={active ? "#222222" : "#c1c1c1"} />
      <rect x="1" y="9" width="16" height="4" rx="1.5" fill={active ? "#222222" : "#c1c1c1"} />
    </svg>
  )
}

export default function WishListView({ items }: WishListViewProps) {
  const [view, setView] = useState<ViewMode>("grid")

  return (
    <div>
      {/* ヘッダー */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-[#222222]">
          ウィッシュリスト
          <span className="ml-2 text-sm font-normal text-[#6a6a6a]">{items.length}件</span>
        </h2>

        <div className="flex items-center gap-1">
          {/* グリッドビュー */}
          <button
            onClick={() => setView("grid")}
            className={`p-2 rounded-lg transition-colors ${
              view === "grid" ? "bg-[#f2f2f2]" : "hover:bg-[#f7f7f7]"
            }`}
            aria-label="グリッド表示"
            style={{ minHeight: 36, minWidth: 36 }}
          >
            <GridIcon active={view === "grid"} />
          </button>
          {/* リストビュー */}
          <button
            onClick={() => setView("list")}
            className={`p-2 rounded-lg transition-colors ${
              view === "list" ? "bg-[#f2f2f2]" : "hover:bg-[#f7f7f7]"
            }`}
            aria-label="リスト表示"
            style={{ minHeight: 36, minWidth: 36 }}
          >
            <ListIcon active={view === "list"} />
          </button>

          <Link
            href="/add"
            className="ml-2 bg-[#222222] text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-[#ff385c] transition-colors"
            style={{ minHeight: 36, display: "flex", alignItems: "center" }}
          >
            + 追加
          </Link>
        </div>
      </div>

      {/* グリッド表示 */}
      {view === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map(item => (
            <WishCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* リスト表示 */}
      {view === "list" && (
        <div className="flex flex-col gap-4">
          {items.map(item => (
            <WishCardList key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
