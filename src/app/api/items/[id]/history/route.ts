import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // 自分のアイテムか確認
  const { data: item } = await supabase
    .from("wish_items")
    .select("id, name, image_url, target_price, price_sources(id, source, url, current_price, lowest_price)")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // 価格履歴を全ソース分まとめて取得（直近90日・最大200件）
  const sourceIds = (item.price_sources ?? []).map((s: { id: string }) => s.id)
  const { data: history } = await supabase
    .from("price_history")
    .select("source_id, price, checked_at")
    .in("source_id", sourceIds)
    .order("checked_at", { ascending: true })
    .limit(200)

  return NextResponse.json({ item, history: history ?? [] })
}
