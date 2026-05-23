import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "TrackCard",
  description: "Jogo web de cartas automotivas com batalhas por especificacoes tecnicas.",
};

const navItems = [
  { href: "/cars", label: "Carros" },
  { href: "/battle", label: "Batalha" },
  { href: "/admin/import", label: "Importar" },
  { href: "/admin/review", label: "Revisar" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        <div className="app-shell">
          <header className="site-header">
            <div className="brand-block">
              <div className="brand-mark">TC</div>
              <div>
                <div className="brand-name">TrackCard</div>
                <div className="brand-tagline">Cartas automotivas, estrategia e pista.</div>
              </div>
            </div>
            <nav className="site-nav" aria-label="Principal">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href} className="nav-link">
                  {item.label}
                </Link>
              ))}
            </nav>
          </header>
          <main className="main-content">{children}</main>
        </div>
      </body>
    </html>
  );
}
