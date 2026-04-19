import Link from "next/link"

export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-[#e9e9e7]">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="font-semibold text-[#191919] text-base tracking-tight">
          wantify
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/add"
            className="bg-[#191919] text-white text-sm font-medium px-4 py-1.5 rounded-md hover:bg-[#37352f] transition-colors"
            style={{ minHeight: 36, display: "flex", alignItems: "center" }}
          >
            + 追加
          </Link>
        </div>
      </div>
    </header>
  )
}
