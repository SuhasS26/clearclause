import type { Metadata } from "next";
import "./globals.css";
import { DocumentsProvider } from "@/context/DocumentsContext";
import { ToastProvider } from "@/context/ToastContext";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "ClearClause | AI Lease & Contract Risk Analyzer",
  description:
    "Spot hidden fees, auto-renewal traps, and one-sided liability clauses in seconds with plain-English redlines and AI-drafted negotiation emails.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#faf9f6] font-sans text-slate-900 antialiased">
        <ToastProvider>
          <DocumentsProvider>
            <div className="flex min-h-screen flex-col">
              <Navbar />
              <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
                {children}
              </main>
              <footer className="border-t border-[#e5e2db] bg-white/70 py-5 text-center text-xs text-slate-500">
                <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
                  <p>
                    ClearClause — AI-assisted plain-English contract review.
                    Informational guidance, not formal legal counsel.
                  </p>
                  <p className="font-medium text-slate-600">
                    Built with Next.js, Tailwind CSS, React Context &amp; Google Gemini
                  </p>
                </div>
              </footer>
            </div>
          </DocumentsProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
