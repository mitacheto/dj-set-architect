import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { SignOutButton } from './sign-out-button';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-border border-b px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <nav className="flex items-center gap-6">
            <a href="/library" className="text-lg font-semibold">
              DJ Set Architect
            </a>
            <a
              href="/library"
              className="text-muted-foreground hover:text-foreground text-sm"
            >
              Library
            </a>
            <a
              href="/library/upload"
              className="text-muted-foreground hover:text-foreground text-sm"
            >
              Upload
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground text-xs">{user.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
