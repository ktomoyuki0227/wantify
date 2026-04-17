import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { getRakutenPrice } from "@/lib/api/rakuten"
import { getYahooPrice } from "@/lib/api/yahoo"
import { getAmazonCurrentPrice } from "@/lib/api/keepa"

// Service role client（RLS をバイパス）
function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

// Vercel Cron または手動トリガーで実行
// cron: 0 8,20 * * * (朝8時・夜8時)
export async function GET() {
  const supabase = createServiceClient()

  const { data: sources, error } = await supabase
    .from("price_sources")
    .select("*, wish_items(user_id, target_price, name)")

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const updates: Promise<void>[] = (sources ?? []).map(async (source) => {
    let newPrice: number | null = null

    if (source.source === "rakuten") newPrice = await getRakutenPrice(source.product_id)
    else if (source.source === "yahoo") newPrice = await getYahooPrice(source.product_id)
    else if (source.source === "amazon") newPrice = await getAmazonCurrentPrice(source.product_id)

    if (newPrice === null) return

    // 価格履歴を記録
    await supabase.from("price_history").insert({ source_id: source.id, price: newPrice })

    // 最安値・現在価格を更新
    const lowestPrice = Math.min(newPrice, source.lowest_price ?? newPrice)
    await supabase.from("price_sources").update({
      current_price: newPrice,
      lowest_price: lowestPrice,
      updated_at: new Date().toISOString(),
    }).eq("id", source.id)

    // 目標価格以下になったら通知
    const targetPrice = source.wish_items?.target_price
    const userId = source.wish_items?.user_id
    if (targetPrice && newPrice <= targetPrice && userId) {
      await supabase.from("notifications").insert({
        user_id: userId,
        item_id: source.item_id,
        notified_price: newPrice,
      })
      // TODO: Gmail通知送信
    }
  })

  await Promise.allSettled(updates)

  return NextResponse.json({ ok: true, checked: (sources ?? []).length })
}
