import { ProductSearchResult } from '@/types'

const BASE_URL = 'https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch'

// 低品質な出品を除外する最低価格（円）
const MIN_PRICE = 500

export async function searchYahoo(keyword: string): Promise<ProductSearchResult[]> {
  const params = new URLSearchParams({
    appid: process.env.YAHOO_APP_ID!,
    query: keyword,
    results: '10',
    sort: '-score',       // 関連性スコア順（本命商品が上位に来る）
    image_size: '300',
    price_from: String(MIN_PRICE),
  })

  const res = await fetch(`${BASE_URL}?${params}`)
  if (!res.ok) throw new Error(`Yahoo API error: ${res.status}`)

  const data = await res.json()

  return (data.hits ?? []).map((hit: YahooHit) => ({
    source: 'yahoo' as const,
    product_id: hit.code,
    name: hit.name,
    image_url: hit.image?.medium ?? '',
    price: hit.price,
    url: hit.url,
  }))
}

export async function getYahooPrice(productCode: string): Promise<number | null> {
  const params = new URLSearchParams({
    appid: process.env.YAHOO_APP_ID!,
    query: productCode,
    results: '1',
  })

  const res = await fetch(`${BASE_URL}?${params}`)
  if (!res.ok) return null

  const data = await res.json()
  return data.hits?.[0]?.price ?? null
}

interface YahooHit {
  code: string
  name: string
  price: number
  url: string
  image?: { medium: string }
}
