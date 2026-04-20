import { ProductSearchResult } from '@/types'

const BASE_URL = 'https://app.rakuten.co.jp/services/api/IchibaItem/Search/20170706'

export async function searchRakuten(keyword: string): Promise<ProductSearchResult[]> {
  const params = new URLSearchParams({
    applicationId: process.env.RAKUTEN_APP_ID!,
    keyword,
    hits: '10',
    imageFlag: '1',
    sort: '+itemPrice',
  })

  const res = await fetch(`${BASE_URL}?${params}`)
  if (!res.ok) throw new Error(`Rakuten API error: ${res.status}`)

  const data = await res.json()

  return (data.Items ?? []).map((item: RakutenItem) => ({
    source: 'rakuten' as const,
    product_id: item.Item.itemCode,
    name: item.Item.itemName,
    image_url: (item.Item.mediumImageUrls?.[0]?.imageUrl ?? '').replace(/_ex=\d+x\d+/, '_ex=600x600'),
    price: item.Item.itemPrice,
    url: item.Item.itemUrl,
  }))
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
