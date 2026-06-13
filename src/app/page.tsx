import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-medium text-blue-600">
          AI Healthcare Voice Assistant
        </p>

        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900">
          Browser-Based AI Hospital Receptionist
        </h1>

        <p className="mt-4 text-slate-600">
          A Week 1 prototype where the user speaks through the browser
          microphone, Gemini generates the receptionist reply, and the browser
          speaks the answer back.
        </p>

        <div className="mt-6">
          <Link
            href="/voice-agent"
            className="inline-flex rounded-lg bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Open Voice Agent
          </Link>
        </div>
      </section>
    </main>
  );
}