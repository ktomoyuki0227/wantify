import { ProductSearchResult } from '@/types'

const BASE_URL = 'https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch'

export async function searchYahoo(keyword: string): Promise<ProductSearchResult[]> {
  const params = new URLSearchParams({
    appid: process.env.YAHOO_APP_ID!,
    query: keyword,
    results: '10',
    sort: '+price',
    image_size: '600',
  })

  const res = await fetch(`${BASE_URL}?${params}`)
  if (!res.ok) throw new Error(`Yahoo API error: ${res.status}`)

  const data = await res.json()

  return (data.hits ?? []).map((hit: YahooHit) => ({
    source: 'yahoo' as const,
    product_id: hit.code,
    name: hit.name,
    image_url: hit.image?.large ?? hit.image?.medium ?? '',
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
  image?: { small: string; medium: string; large: string }
}
