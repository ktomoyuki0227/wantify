"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleLogin() {
    if (!email.trim()) return
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    })
    if (error) {
      setError(error.message)
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  if (sent) {
    return (
      <div className="max-w-sm mx-auto px-4 py-24 flex flex-col items-center text-center gap-4">
        <p className="text-4xl">📬</p>
        <h1 className="text-xl font-bold text-[#222222]">メールを確認してください</h1>
        <p className="text-sm text-[#6a6a6a]">
          <span className="font-semibold">{email}</span> にログインリンクを送りました。
          リンクをクリックするとログインできます。
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-24 flex flex-col gap-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-[#ff385c] mb-1">wantify</h1>
        <p className="text-sm text-[#6a6a6a]">ほしいものを、最安値で手に入れよう。</p>
      </div>

      <div className="flex flex-col gap-3">
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleLogin()}
          placeholder="メールアドレス"
          className="border border-[#c1c1c1] rounded-lg px-4 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#ff385c]"
          style={{ minHeight: 44 }}
        />
        <button
          onClick={handleLogin}
          disabled={loading || !email.trim()}
          className="bg-[#ff385c] text-white font-semibold rounded-lg hover:bg-[#e00b41] transition-colors disabled:opacity-50"
          style={{ minHeight: 44 }}
        >
          {loading ? "送信中..." : "ログインリンクを送る"}
        </button>
      </div>

      {error && (
        <p className="text-sm text-[#c13515] bg-red-50 px-4 py-2 rounded-lg text-center">{error}</p>
      )}

      <p className="text-xs text-[#6a6a6a] text-center">
        アカウントがない場合も同じメールアドレスで自動登録されます。
      </p>
    </div>
  )
}
