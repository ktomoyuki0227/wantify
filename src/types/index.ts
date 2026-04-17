export type PriceSource = 'rakuten' | 'yahoo' | 'amazon'

export interface WishItem {
  id: string
  user_id: string
  name: string
  image_url: string | null
  target_price: number | null
  created_at: string
  price_sources?: PriceSourceRecord[]
}

export interface PriceSourceRecord {
  id: string
  item_id: string
  source: PriceSource
  product_id: string
  url: string
  current_price: number | null
  lowest_price: number | null
}

export interface PriceHistory {
  id: string
  source_id: string
  price: number
  checked_at: string
}

export interface ProductSearchResult {
  source: PriceSource
  product_id: string
  name: string
  image_url: string
  price: number
  url: string
}
