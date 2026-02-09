import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SignOutButton } from '@/app/components/sign-out-button'

export default async function Home() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4 rounded-2xl bg-white/80 p-6 shadow-sm ring-1 ring-warm-200 backdrop-blur">
        <h1 className="text-3xl font-bold text-warm-800">Welcome back</h1>
        <p className="text-sm text-sand-700">You are signed in as:</p>
        <p className="break-all text-sm font-medium text-warm-800">{user.email}</p>
        <div className="pt-2">
          <SignOutButton />
        </div>
      </div>
    </main>
  )
}
