import Link from "next/link"

export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-[#ebebeb]">
      <div className="max-w-5xl mx-auto px-5 h-12 flex items-center">
        <Link
          href="/"
          className="text-sm font-semibold tracking-tight text-[#111110] hover:opacity-70 transition-opacity"
        >
          wantify
        </Link>
      </div>
    </header>
  )
}
