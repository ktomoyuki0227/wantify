import { NextRequest, NextResponse } from "next/server"
import { searchRakuten } from "@/lib/api/rakuten"
import { searchYahoo } from "@/lib/api/yahoo"

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")
  if (!q) return NextResponse.json({ error: "q is required" }, { status: 400 })

  const [rakutenResults, yahooResults] = await Promise.allSettled([
    searchRakuten(q),
    searchYahoo(q),
  ])

  const results = [
    ...(rakutenResults.status === "fulfilled" ? rakutenResults.value : []),
    ...(yahooResults.status === "fulfilled" ? yahooResults.value : []),
  ]

  // 各APIが返す順（関連性・人気順）を尊重しつつ、同一ソース内の順序を保持
  // 楽天・Yahooを交互に並べて両サイトの結果をバランスよく表示
  const rakuten = rakutenResults.status === "fulfilled" ? rakutenResults.value : []
  const yahoo   = yahooResults.status === "fulfilled"   ? yahooResults.value   : []
  const merged: typeof results = []
  const max = Math.max(rakuten.length, yahoo.length)
  for (let i = 0; i < max; i++) {
    if (rakuten[i]) merged.push(rakuten[i])
    if (yahoo[i])   merged.push(yahoo[i])
  }

  return NextResponse.json({ results: merged })
}
