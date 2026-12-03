import Link from "next/link";

export default function Shell({ children }) {
  return (
    <div className="min-h-screen bg-[#faf6f0] text-stone-900">
      <header className="border-b border-stone-200">
        <div className="mx-auto max-w-2xl px-4 py-4">
          <Link href="/" className="font-semibold text-orange-800">
            AI Mock Interview
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8">{children}</main>
    </div>
  );
}