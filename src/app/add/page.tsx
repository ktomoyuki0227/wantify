"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { ProductSearchResult } from "@/types"

type Tab = "search" | "url"

export default function AddPage() {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>("search")
  const [query, setQuery] = useState("")
  const [url, setUrl] = useState("")
  const [results, setResults] = useState<ProductSearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSearch() {
    if (!query.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
      if (!res.ok) throw new Error("検索に失敗しました")
      const data = await res.json()
      setResults(data.results ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
    } finally {
      setLoading(false)
    }
  }

  async function handleAddFromResult(result: ProductSearchResult) {
    setLoading(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push("/auth/login"); return }

      const { data: item, error: itemErr } = await supabase
        .from("wish_items")
        .insert({ user_id: user.id, name: result.name, image_url: result.image_url })
        .select()
        .single()
      if (itemErr) throw itemErr

      await supabase.from("price_sources").insert({
        item_id: item.id,
        source: result.source,
        product_id: result.product_id,
        url: result.url,
        current_price: result.price,
        lowest_price: result.price,
      })

      router.push("/")
    } catch (e) {
      setError(e instanceof Error ? e.message : "追加に失敗しました")
    } finally {
      setLoading(false)
    }
  }

  async function handleAddFromUrl() {
    if (!url.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/fetch-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      })
      if (!res.ok) throw new Error("URLの取得に失敗しました")
      const result: ProductSearchResult = await res.json()
      await handleAddFromResult(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-[#222222] mb-6">商品を追加</h1>

      {/* タブ切り替え */}
      <div className="flex gap-2 mb-6">
        {(["search", "url"] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
              tab === t
                ? "bg-[#222222] text-white"
                : "bg-[#f2f2f2] text-[#6a6a6a] hover:bg-[#e0e0e0]"
            }`}
            style={{ minHeight: 44 }}
          >
            {t === "search" ? "キーワード検索" : "URLで登録"}
          </button>
        ))}
      </div>

      {/* 検索タブ */}
      {tab === "search" && (
        <div className="flex flex-col gap-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              placeholder="例: AirPods Pro, Nintendo Switch..."
              className="flex-1 border border-[#c1c1c1] rounded-lg px-4 py-2 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#ff385c]"
              style={{ minHeight: 44 }}
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="bg-[#ff385c] text-white px-5 rounded-lg font-medium text-sm hover:bg-[#e00b41] transition-colors disabled:opacity-50"
              style={{ minHeight: 44 }}
            >
              検索
            </button>
          </div>

          {/* 検索結果 */}
          {results.length > 0 && (
            <ul className="flex flex-col gap-3">
              {results.map(r => (
                <li
                  key={`${r.source}-${r.product_id}`}
                  className="flex items-center gap-3 p-3 rounded-[14px] border border-[#f2f2f2]"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  {r.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.image_url} alt={r.name} className="w-16 h-16 object-cover rounded-lg flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#222222] line-clamp-2">{r.name}</p>
                    <p className="text-sm text-[#ff385c] font-bold mt-0.5">¥{r.price.toLocaleString()}</p>
                    <span className="text-xs text-[#6a6a6a]">
                      {r.source === "rakuten" ? "楽天" : r.source === "yahoo" ? "Yahoo" : "Amazon"}
                    </span>
                  </div>
                  <button
                    onClick={() => handleAddFromResult(r)}
                    disabled={loading}
                    className="bg-[#222222] text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-[#ff385c] transition-colors flex-shrink-0 disabled:opacity-50"
                    style={{ minHeight: 36 }}
                  >
                    追加
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* URLタブ */}
      {tab === "url" && (
        <div className="flex flex-col gap-4">
          <input
            type="url"
            value={url}
            onChange={e => setUrl(e.target.value)}
            placeholder="楽天・Yahoo・AmazonのURLを貼り付け"
            className="border border-[#c1c1c1] rounded-lg px-4 py-2 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#ff385c]"
            style={{ minHeight: 44 }}
          />
          <button
            onClick={handleAddFromUrl}
            disabled={loading || !url.trim()}
            className="bg-[#ff385c] text-white font-semibold py-3 rounded-lg hover:bg-[#e00b41] transition-colors disabled:opacity-50"
            style={{ minHeight: 44 }}
          >
            {loading ? "取得中..." : "この商品を追加"}
          </button>
        </div>
      )}

      {error && (
        <p className="mt-4 text-sm text-[#c13515] bg-red-50 px-4 py-2 rounded-lg">{error}</p>
      )}
    </div>
  )
}
