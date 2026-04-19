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
        className="text-sm text-[#6a6a6a] hover:text-[#222222] flex items-center gap-1 mb-6"
      >
        ← ウィッシュリストに戻る
      </Link>

      {/* 商品画像 */}
      <div className="relative aspect-[4/3] bg-[#f2f2f2] rounded-[20px] overflow-hidden mb-6">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 640px"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-6xl text-[#c1c1c1]">
            🛍
          </div>
        )}
        {isAtTarget && (
          <span className="absolute top-4 left-4 bg-[#ff385c] text-white text-sm font-semibold px-3 py-1 rounded-[14px]">
            目標価格以下！
          </span>
        )}
      </div>

      {/* 商品名 */}
      <h1 className="text-lg font-bold text-[#222222] mb-4 leading-snug">
        {item.name}
      </h1>

      {/* 価格サマリー */}
      <div className="flex gap-4 mb-6">
        <div className="flex-1 bg-[#f7f7f7] rounded-[14px] p-4">
          <p className="text-xs text-[#6a6a6a] mb-1">現在の最安値</p>
          <p className="text-xl font-bold text-[#222222]">
            {currentPrice !== null ? `¥${currentPrice.toLocaleString()}` : "—"}
          </p>
        </div>
        {item.target_price && (
          <div className="flex-1 bg-[#f7f7f7] rounded-[14px] p-4">
            <p className="text-xs text-[#6a6a6a] mb-1">目標価格</p>
            <p className={`text-xl font-bold ${isAtTarget ? "text-[#ff385c]" : "text-[#222222]"}`}>
              ¥{item.target_price.toLocaleString()}
            </p>
          </div>
        )}
        {lowestPrice !== null && lowestPrice < (currentPrice ?? Infinity) && (
          <div className="flex-1 bg-[#f7f7f7] rounded-[14px] p-4">
            <p className="text-xs text-[#6a6a6a] mb-1">過去最安値</p>
            <p className="text-xl font-bold text-[#222222]">
              ¥{lowestPrice.toLocaleString()}
            </p>
          </div>
        )}
      </div>

      {/* 価格推移グラフ */}
      <section className="mb-6">
        <h2 className="text-sm font-semibold text-[#222222] mb-3">価格推移</h2>
        <div
          className="bg-white rounded-[20px] p-4"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <PriceChart history={history} targetPrice={item.target_price} />
        </div>
      </section>

      {/* 各サイトで購入 */}
      {sources.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-[#222222] mb-3">各サイトで見る</h2>
          <ul className="flex flex-col gap-2">
            {sources.map(source => (
              <li key={source.id}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 bg-white rounded-[14px] hover:bg-[#f7f7f7] transition-colors"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#222222]">
                      {SOURCE_LABEL[source.source] ?? source.source}
                    </p>
                    {source.current_price && (
                      <p className="text-sm text-[#6a6a6a] mt-0.5">
                        ¥{source.current_price.toLocaleString()}
                      </p>
                    )}
                  </div>
                  <span className="text-[#6a6a6a] text-sm">→</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
