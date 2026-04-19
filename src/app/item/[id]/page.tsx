import { notFound, redirect } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import PriceChart from "@/components/PriceChart"

interface PriceSource {
  id: string
  source: "rakuten" | "yahoo" | "amazon"
  url: string
  current_price: number | null
  lowest_price: number | null
}

interface HistoryPoint {
  source_id: string
  price: number
  checked_at: string
}

const SOURCE_LABEL: Record<string, string> = {
  rakuten: "楽天市場",
  yahoo: "Yahoo!ショッピング",
  amazon: "Amazon",
}

export default async function ItemPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: item } = await supabase
    .from("wish_items")
    .select("*, price_sources(*)")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (!item) notFound()

  const sources: PriceSource[] = item.price_sources ?? []
  const sourceIds = sources.map(s => s.id)

  const { data: historyRaw } = await supabase
    .from("price_history")
    .select("source_id, price, checked_at")
    .in("source_id", sourceIds.length > 0 ? sourceIds : ["none"])
    .order("checked_at", { ascending: true })
    .limit(200)

  const history: HistoryPoint[] = historyRaw ?? []

  const currentPrice = sources.length > 0
    ? Math.min(...sources.map(s => s.current_price ?? Infinity).filter(p => p !== Infinity))
    : null
  const lowestPrice = sources.length > 0
    ? Math.min(...sources.map(s => s.lowest_price ?? Infinity).filter(p => p !== Infinity))
    : null

  const isAtTarget =
    currentPrice !== null &&
    item.target_price !== null &&
    currentPrice <= item.target_price

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      {/* 戻るリンク */}
      <Link
        href="/"
        className="text-xs text-[#9b9a97] hover:text-[#191919] flex items-center gap-1 mb-6 transition-colors"
      >
        ← 戻る
      </Link>

      {/* 商品画像 */}
      <div className="relative aspect-[4/3] bg-[#f7f7f5] rounded-lg overflow-hidden mb-5">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 640px"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl text-[#c7c7c4]">
            🛍
          </div>
        )}
        {isAtTarget && (
          <span className="absolute top-3 left-3 bg-[#191919] text-white text-xs font-medium px-2 py-1 rounded">
            目標価格以下
          </span>
        )}
      </div>

      {/* 商品名 */}
      <h1 className="text-base font-semibold text-[#191919] mb-5 leading-snug">
        {item.name}
      </h1>

      {/* 価格サマリー */}
      <div className="flex gap-3 mb-6">
        <div className="flex-1 bg-[#f7f7f5] rounded-lg p-3 border border-[#e9e9e7]">
          <p className="text-[10px] text-[#9b9a97] mb-1">現在の最安値</p>
          <p className="text-lg font-semibold text-[#191919]">
            {currentPrice !== null ? `¥${currentPrice.toLocaleString()}` : "—"}
          </p>
        </div>
        {item.target_price && (
          <div className={`flex-1 rounded-lg p-3 border ${isAtTarget ? "bg-[#191919] border-[#191919]" : "bg-[#f7f7f5] border-[#e9e9e7]"}`}>
            <p className={`text-[10px] mb-1 ${isAtTarget ? "text-white/60" : "text-[#9b9a97]"}`}>目標価格</p>
            <p className={`text-lg font-semibold ${isAtTarget ? "text-white" : "text-[#191919]"}`}>
              ¥{item.target_price.toLocaleString()}
            </p>
          </div>
        )}
        {lowestPrice !== null && lowestPrice < (currentPrice ?? Infinity) && (
          <div className="flex-1 bg-[#f7f7f5] rounded-lg p-3 border border-[#e9e9e7]">
            <p className="text-[10px] text-[#9b9a97] mb-1">過去最安値</p>
            <p className="text-lg font-semibold text-[#191919]">
              ¥{lowestPrice.toLocaleString()}
            </p>
          </div>
        )}
      </div>

      {/* 価格推移グラフ */}
      <section className="mb-6">
        <h2 className="text-xs font-medium text-[#787774] mb-2">価格推移</h2>
        <div
          className="bg-white rounded-lg p-4 border border-[#e9e9e7]"
        >
          <PriceChart
            history={history}
            targetPrice={item.target_price}
            currentPrice={currentPrice}
          />
        </div>
      </section>

      {/* 各サイトで購入 */}
      {sources.length > 0 && (
        <section>
          <h2 className="text-xs font-medium text-[#787774] mb-2">各サイトで見る</h2>
          <ul className="flex flex-col gap-1.5">
            {sources.map(source => (
              <li key={source.id}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-4 py-3 bg-white rounded-lg border border-[#e9e9e7] hover:bg-[#f7f7f5] transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-[#191919]">
                      {SOURCE_LABEL[source.source] ?? source.source}
                    </p>
                    {source.current_price && (
                      <p className="text-xs text-[#9b9a97] mt-0.5">
                        ¥{source.current_price.toLocaleString()}
                      </p>
                    )}
                  </div>
                  <span className="text-[#9b9a97] text-sm">→</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
