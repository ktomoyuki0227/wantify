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

function SourceBadge({ source }: { source: string }) {
  const label = source === "rakuten" ? "楽天" : source === "yahoo" ? "Yahoo" : "Amazon"
  return (
    <span className="text-[10px] text-[#787774] border border-[#e9e9e7] rounded px-1.5 py-0.5 bg-[#f7f7f5]">
      {label}
    </span>
  )
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <circle cx="9" cy="9" r="8.5" stroke="#191919" />
      <path d="M5.5 9.5l2.5 2.5 4.5-5" stroke="#191919" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function AddPage() {
  const router = useRouter()
  const [input, setInput] = useState("")
  const [mode, setMode] = useState<"idle" | "searching" | "url-fetching">("idle")
  const [results, setResults] = useState<ResultWithMeta[]>([])
  const [error, setError] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const isUrl = URL_RE.test(input.trim())

  // キーワード検索（Debounce）
  const runSearch = useCallback(async (q: string) => {
    setMode("searching")
    setError(null)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      if (!res.ok) throw new Error("検索に失敗しました")
      const data = await res.json()
      const raw: ProductSearchResult[] = data.results ?? []
      setResults(raw.map(r => ({ ...r, targetPrice: "", state: "idle" })))
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
    } finally {
      setMode("idle")
    }
  }, [])

  // URL取得
  const fetchUrl = useCallback(async (url: string) => {
    setMode("url-fetching")
    setError(null)
    setResults([])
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
    } finally {
      setMode("idle")
    }
  }, [])

  useEffect(() => {
    const q = input.trim()
    if (!q) { setResults([]); setMode("idle"); return }

    if (isUrl) {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => fetchUrl(q), 800)
    } else {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => runSearch(q), 600)
    }
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [input, isUrl, runSearch, fetchUrl])

  async function handleAdd(index: number) {
    const result = results[index]
    setResults(prev => prev.map((r, i) => i === index ? { ...r, state: "adding" } : r))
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
          target_price: targetPriceNum && !isNaN(targetPriceNum) ? targetPriceNum : null,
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

      // 追加完了 → 1秒後にカードを消す
      setResults(prev => prev.map((r, i) => i === index ? { ...r, state: "done" } : r))
      setTimeout(() => {
        setResults(prev => prev.filter((_, i) => i !== index))
      }, 900)
    } catch (e) {
      setError(e instanceof Error ? e.message : "追加に失敗しました")
      setResults(prev => prev.map((r, i) => i === index ? { ...r, state: "idle" } : r))
    }
  }

  function updateTargetPrice(index: number, value: string) {
    setResults(prev => prev.map((r, i) => i === index ? { ...r, targetPrice: value } : r))
  }

  const isLoading = mode !== "idle"

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* 戻るリンク */}
      <Link href="/" className="text-xs text-[#9b9a97] hover:text-[#191919] transition-colors mb-6 block">
        ← ウィッシュリストに戻る
      </Link>

      {/* 検索バー */}
      <div className="relative mb-6">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9b9a97]">
          {isLoading ? (
            <svg className="animate-spin" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6" stroke="#e9e9e7" strokeWidth="2" />
              <path d="M14 8a6 6 0 00-6-6" stroke="#191919" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="7" cy="7" r="5" stroke="#9b9a97" strokeWidth="1.5" />
              <path d="M11 11l2.5 2.5" stroke="#9b9a97" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          )}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onPaste={e => {
            const pasted = e.clipboardData.getData("text")
            if (URL_RE.test(pasted.trim())) {
              e.preventDefault()
              setInput(pasted.trim())
            }
          }}
          placeholder="商品名またはURLを入力..."
          className="w-full h-12 pl-10 pr-4 border border-[#e9e9e7] rounded-lg text-sm text-[#191919] placeholder:text-[#9b9a97] focus:outline-none focus:border-[#191919] bg-white transition-colors"
          autoFocus
        />
        {input && (
          <button
            onClick={() => { setInput(""); setResults([]); inputRef.current?.focus() }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9b9a97] hover:text-[#191919] transition-colors text-xs"
          >
            ✕
          </button>
        )}
      </div>

      {/* URL検出時のヒント */}
      {isUrl && mode === "url-fetching" && (
        <p className="text-xs text-[#787774] mb-4 animate-pulse">URLから商品情報を取得中...</p>
      )}

      {/* 初期表示ヒント */}
      {!input && (
        <div className="text-center py-16 text-[#c7c7c4]">
          <p className="text-sm">入力すると自動で検索されます</p>
          <p className="text-xs mt-1">URLを貼り付けると商品情報を自動取得します</p>
        </div>
      )}

      {/* エラー */}
      {error && (
        <p className="text-xs text-[#eb5757] bg-red-50 border border-red-100 px-3 py-2 rounded-md mb-4">
          {error}
        </p>
      )}

      {/* 検索結果 */}
      {results.length > 0 && (
        <ul className="flex flex-col gap-2">
          {results.map((r, i) => (
            <li
              key={`${r.source}-${r.product_id}`}
              className={`bg-white border border-[#e9e9e7] rounded-lg overflow-hidden transition-all duration-500 ${
                r.state === "done" ? "opacity-0 scale-98 pointer-events-none" : "opacity-100"
              }`}
              style={{ transform: r.state === "done" ? "scale(0.98)" : "scale(1)" }}
            >
              <div className="flex gap-0">
                {/* 商品画像 */}
                <div className="relative w-24 h-24 flex-shrink-0 bg-[#f7f7f5]">
                  {r.image_url ? (
                    <Image
                      src={r.image_url}
                      alt={r.name}
                      fill
                      className="object-cover"
                      sizes="96px"
                      unoptimized
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl text-[#c7c7c4]">🛍</div>
                  )}
                </div>

                {/* 商品情報 */}
                <div className="flex-1 px-4 py-3 flex flex-col justify-between min-w-0">
                  <div>
                    <p className="text-sm font-medium text-[#191919] line-clamp-2 leading-snug mb-1">
                      {r.name}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#191919]">
                        ¥{r.price.toLocaleString()}
                      </span>
                      <SourceBadge source={r.source} />
                    </div>
                  </div>

                  {/* 目標価格 + 追加ボタン */}
                  <div className="flex items-center gap-2 mt-2">
                    <div className="relative flex-1 max-w-[160px]">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#9b9a97]">¥</span>
                      <input
                        type="number"
                        value={r.targetPrice}
                        onChange={e => updateTargetPrice(i, e.target.value)}
                        placeholder="目標価格（任意）"
                        className="w-full h-8 pl-6 pr-2 border border-[#e9e9e7] rounded text-xs text-[#191919] placeholder:text-[#c7c7c4] focus:outline-none focus:border-[#191919] bg-white transition-colors"
                      />
                    </div>

                    <button
                      onClick={() => handleAdd(i)}
                      disabled={r.state !== "idle"}
                      className={`h-8 px-4 rounded text-xs font-medium transition-all flex items-center gap-1.5 flex-shrink-0 ${
                        r.state === "done"
                          ? "bg-[#f7f7f5] text-[#787774]"
                          : r.state === "adding"
                          ? "bg-[#f7f7f5] text-[#9b9a97] cursor-not-allowed"
                          : "bg-[#191919] text-white hover:bg-[#37352f]"
                      }`}
                    >
                      {r.state === "done" ? (
                        <><CheckIcon /> 追加済み</>
                      ) : r.state === "adding" ? (
                        "追加中..."
                      ) : (
                        "追加"
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* 検索したが結果なし */}
      {!isLoading && input && !isUrl && results.length === 0 && !error && (
        <p className="text-sm text-center text-[#9b9a97] py-12">
          「{input}」の検索結果がありません
        </p>
      )}
    </div>
  )
}
