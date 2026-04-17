import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import WishCard from "@/components/WishCard"
import { WishItem } from "@/types"

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // 未ログイン時はランディング表示
  if (!user) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-24 flex flex-col items-center text-center gap-6">
        <h1 className="text-4xl font-bold text-[#222222] tracking-tight">
          ほしいものを、<br />最安値で手に入れよう。
        </h1>
        <p className="text-lg text-[#6a6a6a] max-w-md">
          気になった商品を1〜3タップで記録。<br />
          価格が下がったら自動でお知らせします。
        </p>
        <Link
          href="/auth/login"
          className="bg-[#ff385c] text-white font-semibold px-8 py-3 rounded-lg hover:bg-[#e00b41] transition-colors"
          style={{ minHeight: 44, display: "flex", alignItems: "center" }}
        >
          無料で始める
        </Link>
      </div>
    )
  }

  // ウィッシュリスト取得
  const { data: items } = await supabase
    .from("wish_items")
    .select("*, price_sources(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const wishItems = (items ?? []) as WishItem[]

  if (wishItems.length === 0) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-24 flex flex-col items-center text-center gap-4">
        <p className="text-5xl">🛍</p>
        <p className="text-xl font-semibold text-[#222222]">まだ何も登録されていません</p>
        <p className="text-[#6a6a6a]">ほしいものを追加してみましょう</p>
        <Link
          href="/add"
          className="bg-[#222222] text-white font-medium px-6 py-2.5 rounded-lg hover:bg-[#ff385c] transition-colors mt-2"
          style={{ minHeight: 44, display: "flex", alignItems: "center" }}
        >
          + 最初のアイテムを追加
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-[#222222]">
          ウィッシュリスト
          <span className="ml-2 text-sm font-normal text-[#6a6a6a]">{wishItems.length}件</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {wishItems.map(item => (
          <WishCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  )
}
