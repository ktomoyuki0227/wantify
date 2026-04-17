import Link from "next/link"

export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-[#c1c1c1]">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="text-[#ff385c] font-bold text-xl tracking-tight">
          wantify
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Link
            href="/add"
            className="bg-[#222222] text-white text-sm font-medium px-5 py-2 rounded-lg hover:bg-[#ff385c] transition-colors"
            style={{ minHeight: 44, display: "flex", alignItems: "center" }}
          >
            + 追加
          </Link>
          <Link
            href="/settings"
            className="w-9 h-9 rounded-full bg-[#f2f2f2] flex items-center justify-center text-[#222222] hover:shadow-md transition-shadow"
            aria-label="設定"
          >
            ⚙
          </Link>
        </div>
      </div>
    </header>
  )
}
