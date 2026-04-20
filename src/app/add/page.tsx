"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { ProductSearchResult } from "@/types"

const URL_RE = /^https?:\/\//i

interface ResultWithMeta extends ProductSearchResult {
  targetPrice: string
  state: "idle" | "adding" | "done"
}

function Spinner() {
  return (
    <svg className="animate-spin" width="14" height="14" viewBox="0 0 14 14" fill="none">
      <circle cx="7" cy="7" r="5.5" stroke="#ebebeb" strokeWidth="2" />
      <path d="M12.5 7a5.5 5.5 0 00-5.5-5.5" stroke="#111110" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <circle cx="6" cy="6" r="4.5" stroke="#b8b7b3" strokeWidth="1.4" />
      <path d="M10 10l2 2" stroke="#b8b7b3" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export default function AddPage() {
  const router = useRouter()
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<ResultWithMeta[]>([])
  const [error, setError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setMounted(true); inputRef.current?.focus() }, [])

  const isUrl = URL_RE.test(input.trim())

  const runSearch = useCallback(async (q: string) => {
    setLoading(true); setError(null)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      if (!res.ok) throw new Error("検索に失敗しました")
      const data = await res.json()
      setResults((data.results ?? []).map((r: ProductSearchResult) => ({
        ...r, targetPrice: "", state: "idle" as const
      })))
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
    } finally { setLoading(false) }
  }, [])

  const fetchUrl = useCallback(async (url: string) => {
    setLoading(true); setError(null); setResults([])
    try {
      const res = await fetch("/api/fetch-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      })
      if (!res.ok) throw new Error("URLから商品を取得できませんでした")
      const r: ProductSearchResult = await res.json()
      setResults([{ ...r, targetPrice: "", state: "idle" }])
    } catch (e) {
      setError(e instanceof Error ? e.message : "URLから商品を取得できませんでした")
    } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    const q = input.trim()
    if (!q) { setResults([]); return }
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      if (isUrl) fetchUrl(q)
      else runSearch(q)
    }, isUrl ? 800 : 600)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [input, isUrl, runSearch, fetchUrl])

  async function handleAdd(index: number) {
    const r = results[index]
    setResults(prev => prev.map((x, i) => i === index ? { ...x, state: "adding" } : x))
    setError(null)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push("/auth/login"); return }

      const tp = r.targetPrice.trim() ? parseInt(r.targetPrice.replace(/,/g, ""), 10) : null

      const { data: item, error: itemErr } = await supabase
        .from("wish_items")
        .insert({ user_id: user.id, name: r.name, image_url: r.image_url, target_price: tp && !isNaN(tp) ? tp : null })
        .select().single()
      if (itemErr) throw itemErr

      await supabase.from("price_sources").insert({
        item_id: item.id, source: r.source, product_id: r.product_id,
        url: r.url, current_price: r.price, lowest_price: r.price,
      })

      setResults(prev => prev.map((x, i) => i === index ? { ...x, state: "done" } : x))
      setTimeout(() => setResults(prev => prev.filter((_, i) => i !== index)), 800)
    } catch (e) {
      setError(e instanceof Error ? e.message : "追加に失敗しました")
      setResults(prev => prev.map((x, i) => i === index ? { ...x, state: "idle" } : x))
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-5 py-8">
      {/* Back */}
      <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#878784] hover:text-[#111110] transition-colors mb-8">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M8 2L4 6l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        ウィッシュリストに戻る
      </Link>

      {/* Page title */}
      <h1 className="text-[11px] font-medium tracking-widest uppercase text-[#b8b7b3] mb-5">
        商品を追加
      </h1>

      {/* Search bar */}
      <div className="relative mb-1">
        <div className="absolute left-4 top-1/2 -translate-y-1/2">
          {loading ? <Spinner /> : <SearchIcon />}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onPaste={e => {
            const t = e.clipboardData.getData("text").trim()
            if (URL_RE.test(t)) { e.preventDefault(); setInput(t) }
          }}
          placeholder="商品名またはURLを入力..."
          className="w-full h-12 pl-10 pr-10 text-sm text-[#111110] placeholder:text-[#b8b7b3] bg-white border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#111110] transition-colors"
        />
        {input && (
          <button
            onClick={() => { setInput(""); setResults([]); setError(null); inputRef.current?.focus() }}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#b8b7b3] hover:text-[#111110] transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {/* Hint */}
      <p className="text-[11px] text-[#b8b7b3] mb-6 pl-1">
        {!input ? "入力すると自動検索します。URLをそのまま貼り付けることもできます。"
          : isUrl ? "URLから商品情報を取得中..."
          : loading ? `「${input}」を検索中...`
          : "\u00A0"}
      </p>

      {/* Error */}
      {error && (
        <div className="mb-4 px-3.5 py-2.5 rounded-md bg-red-50 border border-red-100 text-xs text-[#d44c47]">
          {error}
        </div>
      )}

      {/* Empty state */}
      {!input && !loading && (
        <div className="py-20 text-center">
          <p className="text-[13px] text-[#b8b7b3]">登録したい商品を検索してみましょう</p>
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <ul
          className={`flex flex-col gap-2 transition-opacity duration-300 ${mounted ? "opacity-100" : "opacity-0"}`}
        >
          {results.map((r, i) => (
            <li
              key={`${r.source}-${r.product_id}`}
              className={`bg-white border border-[#ebebeb] rounded-lg overflow-hidden transition-all duration-500 ${
                r.state === "done" ? "opacity-0 scale-[0.98]" : "opacity-100 scale-100"
              }`}
            >
              <div className="flex">
                {/* Thumbnail */}
                <div className="relative w-20 h-20 flex-shrink-0 bg-[#f4f4f3]">
                  {r.image_url ? (
                    <Image src={r.image_url} alt={r.name} fill className="object-cover" sizes="80px" unoptimized />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl text-[#b8b7b3]">🛍</div>
                  )}
                </div>

                {/* Info + actions */}
                <div className="flex-1 px-4 py-3 flex flex-col justify-between min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[13px] font-medium text-[#111110] leading-snug line-clamp-2 flex-1">
                      {r.name}
                    </p>
                    <span className="text-[10px] text-[#878784] bg-[#f4f4f3] px-1.5 py-0.5 rounded-sm shrink-0 mt-0.5">
                      {r.source === "rakuten" ? "楽天" : r.source === "yahoo" ? "Yahoo" : "Amazon"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-2.5">
                    <p className="text-sm font-semibold text-[#111110] price mr-1">
                      ¥{r.price.toLocaleString()}
                    </p>
                    <div className="flex-1 relative max-w-[140px]">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#b8b7b3]">¥</span>
                      <input
                        type="number"
                        value={r.targetPrice}
                        onChange={e => setResults(prev => prev.map((x, j) => j === i ? { ...x, targetPrice: e.target.value } : x))}
                        placeholder="目標価格（任意）"
                        className="w-full h-8 pl-6 pr-2 text-xs text-[#111110] placeholder:text-[#b8b7b3] border border-[#ebebeb] rounded focus:outline-none focus:border-[#111110] transition-colors bg-white"
                      />
                    </div>
                    <button
                      onClick={() => handleAdd(i)}
                      disabled={r.state !== "idle"}
                      className={`h-8 px-4 text-xs font-medium rounded transition-all shrink-0 ${
                        r.state === "done"
                          ? "bg-[#f4f4f3] text-[#878784]"
                          : r.state === "adding"
                          ? "bg-[#f4f4f3] text-[#b8b7b3] cursor-not-allowed"
                          : "bg-[#111110] text-white hover:bg-[#333332]"
                      }`}
                    >
                      {r.state === "done" ? "追加済み" : r.state === "adding" ? "追加中..." : "追加"}
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* No results */}
      {!loading && input && !isUrl && results.length === 0 && !error && (
        <p className="text-center text-sm text-[#b8b7b3] py-16">
          「{input}」の検索結果がありません
        </p>
      )}
    </div>
  )
}
