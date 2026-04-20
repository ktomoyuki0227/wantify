import Link from "next/link"

export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-[#e9e9e7]">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="font-semibold text-[#191919] text-base tracking-tight">
          wantify
        </Link>

      </div>
    </header>
  )
}
