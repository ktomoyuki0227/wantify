"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { ProductSearchResult } from "@/types"

type Tab = "search" | "url"

interface ResultWithTargetPrice extends ProductSearchResult {
  targetPrice: string
}

export default function AddPage() {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>("search")
  const [query, setQuery] = useState("")
  const [url, setUrl] = useState("")
  const [results, setResults] = useState<ResultWithTargetPrice[]>([])
  const [loading, setLoading] = useState(false)
  const [urlLoading, setUrlLoading] = useState(false)
  const [urlResult, setUrlResult] = useState<ResultWithTargetPrice | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [addingId, setAddingId] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // キーワード自動検索（Debounce 600ms）
  useEffect(() => {
    if (tab !== "search") return
    if (!query.trim()) {
      setResults([])
      return
    }
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        if (!res.ok) throw new Error("検索に失敗しました")
        const data = await res.json()
        const rawResults: ProductSearchResult[] = data.results ?? []
        setResults(rawResults.map(r => ({ ...r, targetPrice: "" })))
      } catch (e) {
        setError(e instanceof Error ? e.message : "エラーが発生しました")
      } finally {
        setLoading(false)
      }
    }, 600)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query, tab])

  // URL貼り付け自動取得
  async function handleUrlFetch(pastedUrl: string) {
    if (!pastedUrl.trim()) return
    setUrlLoading(true)
    setUrlResult(null)
    setError(null)
    try {
      const res = await fetch("/api/fetch-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: pastedUrl }),
      })
      if (!res.ok) throw new Error("URLの取得に失敗しました")
      const result: ProductSearchResult = await res.json()
      setUrlResult({ ...result, targetPrice: "" })
    } catch (e) {
      setError(e instanceof Error ? e.message : "URLから商品を取得できませんでした")
    } finally {
      setUrlLoading(false)
    }
  }

  async function handleAdd(result: ResultWithTargetPrice) {
    const key = `${result.source}-${result.product_id}`
    setAddingId(key)
    setError(null)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push("/auth/login"); return }

      const targetPriceNum = result.targetPrice.trim()
        ? parseInt(result.targetPrice.replace(/,/g, ""), 10)
        : null

      const { data: item, error: itemErr } = await supabase
        .from("wish_items")
        .insert({
          user_id: user.id,
          name: result.name,
          image_url: result.image_url,
          target_price: isNaN(targetPriceNum as number) ? null : targetPriceNum,
        })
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
      setAddingId(null)
    }
  }

  function updateTargetPrice(key: string, value: string) {
    setResults(prev =>
      prev.map(r => `${r.source}-${r.product_id}` === key ? { ...r, targetPrice: value } : r)
    )
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold text-[#222222] mb-5">商品を追加</h1>

      {/* タブ切り替え */}
      <div className="flex gap-2 mb-5">
        {(["search", "url"] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => { setTab(t); setResults([]); setUrlResult(null); setError(null) }}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
              tab === t
                ? "bg-[#222222] text-white"
                : "bg-[#f2f2f2] text-[#6a6a6a] hover:bg-[#e0e0e0]"
            }`}
            style={{ minHeight: 44 }}
          >
            {t === "search" ? "キーワード" : "URLで登録"}
          </button>
        ))}
      </div>

      {/* 検索タブ */}
      {tab === "search" && (
        <div className="flex flex-col gap-4">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="例: AirPods Pro, Nintendo Switch..."
              className="w-full border border-[#c1c1c1] rounded-lg px-4 py-2 pr-10 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#ff385c]"
              style={{ minHeight: 44 }}
              autoFocus
            />
            {loading && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6a6a6a] text-xs animate-pulse">
                検索中...
              </span>
            )}
          </div>

          {/* ヒント */}
          {!query && (
            <p className="text-xs text-[#6a6a6a] text-center pt-2">
              入力すると自動で検索されます
            </p>
          )}

          {/* 検索結果 */}
          {results.length > 0 && (
            <ul className="flex flex-col gap-3">
              {results.map(r => {
                const key = `${r.source}-${r.product_id}`
                return (
                  <li
                    key={key}
                    className="flex flex-col gap-2 p-3 rounded-[14px] border border-[#f2f2f2]"
                    style={{ boxShadow: "var(--shadow-card)" }}
                  >
                    <div className="flex items-center gap-3">
                      {r.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.image_url} alt={r.name} className="w-14 h-14 object-cover rounded-lg flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#222222] line-clamp-2">{r.name}</p>
                        <p className="text-sm text-[#ff385c] font-bold mt-0.5">¥{r.price.toLocaleString()}</p>
                        <span className="text-xs text-[#6a6a6a]">
                          {r.source === "rakuten" ? "楽天" : r.source === "yahoo" ? "Yahoo" : "Amazon"}
                        </span>
                      </div>
                    </div>

                    {/* 目標価格 + 追加ボタン */}
                    <div className="flex gap-2 items-center">
                      <div className="flex-1 relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#6a6a6a]">¥</span>
                        <input
                          type="number"
                          value={r.targetPrice}
                          onChange={e => updateTargetPrice(key, e.target.value)}
                          placeholder="目標価格（任意）"
                          className="w-full border border-[#c1c1c1] rounded-lg pl-7 pr-3 py-1.5 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#ff385c]"
                          style={{ minHeight: 36 }}
                        />
                      </div>
                      <button
                        onClick={() => handleAdd(r)}
                        disabled={addingId === key}
                        className="bg-[#222222] text-white text-sm font-semibold px-4 rounded-lg hover:bg-[#ff385c] transition-colors flex-shrink-0 disabled:opacity-50"
                        style={{ minHeight: 36 }}
                      >
                        {addingId === key ? "追加中..." : "追加"}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {!loading && query && results.length === 0 && (
            <p className="text-sm text-center text-[#6a6a6a] py-4">
              「{query}」の検索結果がありません
            </p>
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
            onPaste={e => {
              const pasted = e.clipboardData.getData("text")
              setUrl(pasted)
              handleUrlFetch(pasted)
            }}
            placeholder="楽天・Yahoo・AmazonのURLを貼り付け"
            className="border border-[#c1c1c1] rounded-lg px-4 py-2 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#ff385c]"
            style={{ minHeight: 44 }}
            autoFocus
          />

          {!url && (
            <p className="text-xs text-[#6a6a6a] text-center">
              URLを貼り付けると自動で商品情報を取得します
            </p>
          )}

          {urlLoading && (
            <p className="text-sm text-center text-[#6a6a6a] animate-pulse py-4">商品情報を取得中...</p>
          )}

          {/* URL取得結果 */}
          {urlResult && !urlLoading && (
            <div
              className="flex flex-col gap-2 p-3 rounded-[14px] border border-[#f2f2f2]"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <div className="flex items-center gap-3">
                {urlResult.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urlResult.image_url} alt={urlResult.name} className="w-14 h-14 object-cover rounded-lg flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#222222] line-clamp-2">{urlResult.name}</p>
                  <p className="text-sm text-[#ff385c] font-bold mt-0.5">¥{urlResult.price.toLocaleString()}</p>
                  <span className="text-xs text-[#6a6a6a]">
                    {urlResult.source === "rakuten" ? "楽天" : urlResult.source === "yahoo" ? "Yahoo" : "Amazon"}
                  </span>
                </div>
              </div>

              {/* 目標価格 + 追加ボタン */}
              <div className="flex gap-2 items-center">
                <div className="flex-1 relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#6a6a6a]">¥</span>
                  <input
                    type="number"
                    value={urlResult.targetPrice}
                    onChange={e => setUrlResult(prev => prev ? { ...prev, targetPrice: e.target.value } : null)}
                    placeholder="目標価格（任意）"
                    className="w-full border border-[#c1c1c1] rounded-lg pl-7 pr-3 py-1.5 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#ff385c]"
                    style={{ minHeight: 36 }}
                  />
                </div>
                <button
                  onClick={() => handleAdd(urlResult)}
                  disabled={addingId !== null}
                  className="bg-[#222222] text-white text-sm font-semibold px-4 rounded-lg hover:bg-[#ff385c] transition-colors flex-shrink-0 disabled:opacity-50"
                  style={{ minHeight: 36 }}
                >
                  {addingId !== null ? "追加中..." : "追加"}
                </button>
              </div>
            </div>
          )}

          {/* 手動フェッチボタン（自動取得が走らなかった場合のフォールバック） */}
          {url && !urlResult && !urlLoading && (
            <button
              onClick={() => handleUrlFetch(url)}
              className="bg-[#ff385c] text-white font-semibold py-3 rounded-lg hover:bg-[#e00b41] transition-colors"
              style={{ minHeight: 44 }}
            >
              商品情報を取得
            </button>
          )}
        </div>
      )}

      {error && (
        <p className="mt-4 text-sm text-[#c13515] bg-red-50 px-4 py-2 rounded-lg">{error}</p>
      )}
    </div>
  )
}
