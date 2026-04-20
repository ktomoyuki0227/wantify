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
    <div className="max-w-xl mx-auto px-5 py-8">
      {/* 戻るリンク */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs text-[#878784] hover:text-[#111110] transition-colors mb-8"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M8 2L4 6l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        ウィッシュリストに戻る
      </Link>

      {/* 商品画像 */}
      <div className="relative aspect-[4/3] bg-[#f4f4f3] rounded-lg overflow-hidden mb-5">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 640px"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl text-[#b8b7b3]">
            🛍
          </div>
        )}
        {isAtTarget && (
          <span className="absolute top-3 left-3 bg-[#111110] text-white text-[10px] font-medium px-2 py-0.5 rounded-sm tracking-wide">
            目標達成
          </span>
        )}
      </div>

      {/* 商品名 */}
      <h1 className="text-base font-semibold text-[#111110] mb-5 leading-snug">
        {item.name}
      </h1>

      {/* 価格サマリー */}
      <div className="flex gap-3 mb-6">
        <div className="flex-1 bg-[#f4f4f3] rounded-lg p-3 border border-[#ebebeb]">
          <p className="text-[10px] text-[#b8b7b3] mb-1">現在の最安値</p>
          <p className="text-lg font-semibold text-[#111110] price">
            {currentPrice !== null ? `¥${currentPrice.toLocaleString()}` : "—"}
          </p>
        </div>
        {item.target_price && (
          <div className={`flex-1 rounded-lg p-3 border ${isAtTarget ? "bg-[#111110] border-[#111110]" : "bg-[#f4f4f3] border-[#ebebeb]"}`}>
            <p className={`text-[10px] mb-1 ${isAtTarget ? "text-white/60" : "text-[#b8b7b3]"}`}>目標価格</p>
            <p className={`text-lg font-semibold price ${isAtTarget ? "text-white" : "text-[#111110]"}`}>
              ¥{item.target_price.toLocaleString()}
            </p>
          </div>
        )}
        {lowestPrice !== null && lowestPrice < (currentPrice ?? Infinity) && (
          <div className="flex-1 bg-[#f4f4f3] rounded-lg p-3 border border-[#ebebeb]">
            <p className="text-[10px] text-[#b8b7b3] mb-1">過去最安値</p>
            <p className="text-lg font-semibold text-[#111110] price">
              ¥{lowestPrice.toLocaleString()}
            </p>
          </div>
        )}
      </div>

      {/* 価格推移グラフ */}
      <section className="mb-6">
        <h2 className="text-[11px] font-medium tracking-widest uppercase text-[#878784] mb-3">価格推移</h2>
        <div className="bg-white rounded-lg p-4 border border-[#ebebeb]">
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
          <h2 className="text-[11px] font-medium tracking-widest uppercase text-[#878784] mb-3">各サイトで見る</h2>
          <ul className="flex flex-col gap-1.5">
            {sources.map(source => (
              <li key={source.id}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-4 py-3 bg-white rounded-lg border border-[#ebebeb] hover:bg-[#f4f4f3] transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-[#111110]">
                      {SOURCE_LABEL[source.source] ?? source.source}
                    </p>
                    {source.current_price && (
                      <p className="text-xs text-[#878784] mt-0.5 price">
                        ¥{source.current_price.toLocaleString()}
                      </p>
                    )}
                  </div>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-[#b8b7b3]">
                    <path d="M3 7h8M8 4l3 3-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
