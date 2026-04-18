import { ProductSearchResult } from '@/types'

const BASE_URL = 'https://app.rakuten.co.jp/services/api/IchibaItem/Search/20170706'

// 低品質な出品を除外する最低価格（円）
const MIN_PRICE = 500

export async function searchRakuten(keyword: string): Promise<ProductSearchResult[]> {
  const params = new URLSearchParams({
    applicationId: process.env.RAKUTEN_APP_ID!,
    keyword,
    hits: '20',          // 多めに取得してフィルター後に絞る
    imageFlag: '1',
    sort: '-reviewCount', // レビュー数順（人気・本命商品が上位に来る）
    minPrice: String(MIN_PRICE),
  })

  const res = await fetch(`${BASE_URL}?${params}`)
  if (!res.ok) throw new Error(`Rakuten API error: ${res.status}`)

  const data = await res.json()

  return (data.Items ?? [])
    .map((item: RakutenItem) => ({
      source: 'rakuten' as const,
      product_id: item.Item.itemCode,
      name: item.Item.itemName,
      image_url: item.Item.mediumImageUrls?.[0]?.imageUrl ?? '',
      price: item.Item.itemPrice,
      url: item.Item.itemUrl,
    }))
    .slice(0, 10)
}

export async function getRakutenPrice(productId: string): Promise<number | null> {
  const params = new URLSearchParams({
    applicationId: process.env.RAKUTEN_APP_ID!,
    itemCode: productId,
  })

  const res = await fetch(`${BASE_URL}?${params}`)
  if (!res.ok) return null

  const data = await res.json()
  return data.Items?.[0]?.Item?.itemPrice ?? null
}

interface RakutenItem {
  Item: {
    itemCode: string
    itemName: string
    itemPrice: number
    itemUrl: string
    mediumImageUrls: { imageUrl: string }[]
  }
}
