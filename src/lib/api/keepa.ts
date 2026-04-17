// Keepa API: Amazon価格履歴の取得（無料枠: 月100リクエスト）
// https://keepa.com/#!discuss/t/request-access-to-the-keepa-api/1305

const BASE_URL = 'https://api.keepa.com'
const DOMAIN = 5 // 5 = Amazon.co.jp

export async function getAmazonPriceHistory(asin: string): Promise<number[]> {
  const params = new URLSearchParams({
    key: process.env.KEEPA_API_KEY!,
    domain: String(DOMAIN),
    asin,
    stats: '1',
  })

  const res = await fetch(`${BASE_URL}/product?${params}`)
  if (!res.ok) throw new Error(`Keepa API error: ${res.status}`)

  const data = await res.json()
  const product = data.products?.[0]
  if (!product) return []

  // csv[0] = Amazon本体の価格履歴 (Keepa形式: [timestamp, price, ...])
  const rawPrices: number[] = product.csv?.[0] ?? []
  const prices: number[] = []

  for (let i = 1; i < rawPrices.length; i += 2) {
    const price = rawPrices[i]
    if (price > 0) prices.push(price) // -1 は在庫切れ
  }

  return prices
}

export async function getAmazonCurrentPrice(asin: string): Promise<number | null> {
  const prices = await getAmazonPriceHistory(asin)
  return prices.length > 0 ? prices[prices.length - 1] : null
}

// Amazon商品URLからASINを抽出する
export function extractAsin(url: string): string | null {
  const match = url.match(/(?:dp|product|gp\/product)\/([A-Z0-9]{10})/)
  return match?.[1] ?? null
}
