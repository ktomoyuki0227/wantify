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

  // 価格順にソート
  results.sort((a, b) => a.price - b.price)

  return NextResponse.json({ results })
}
