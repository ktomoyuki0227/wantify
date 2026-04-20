import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import WishListView from "@/components/WishListView"
import { WishItem } from "@/types"

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return (
      <div className="max-w-5xl mx-auto px-5 py-32 flex flex-col items-center text-center gap-6">
        <h1 className="text-3xl font-semibold tracking-tight text-[#111110]">
          ほしいものを、最安値で。
        </h1>
        <p className="text-[15px] text-[#878784] max-w-sm leading-relaxed">
          気になった商品を登録するだけ。<br />
          価格が下がったら自動でお知らせします。
        </p>
        <Link
          href="/auth/login"
          className="bg-[#111110] text-white text-sm font-medium px-8 py-3 rounded-md hover:bg-[#333332] transition-colors"
        >
          無料で始める
        </Link>
      </div>
    )
  }

  const { data: items } = await supabase
    .from("wish_items")
    .select("*, price_sources(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const wishItems = (items ?? []) as WishItem[]

  if (wishItems.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-5 py-32 flex flex-col items-center text-center gap-4">
        <p className="text-[13px] font-medium tracking-widest uppercase text-[#b8b7b3]">
          ウィッシュリスト
        </p>
        <p className="text-lg font-medium text-[#111110]">まだ何も登録されていません</p>
        <p className="text-sm text-[#878784]">ほしいものを追加してみましょう</p>
        <Link
          href="/add"
          className="mt-2 bg-[#111110] text-white text-sm font-medium px-6 py-2.5 rounded-md hover:bg-[#333332] transition-colors"
        >
          + 最初のアイテムを追加
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-5 py-8">
      <WishListView items={wishItems} />
    </div>
  )
}
