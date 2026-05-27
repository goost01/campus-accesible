import type { Metadata } from "next";
import "./globals.css";
import SessionProvider from "@/components/ui/SessionProvider";

export const metadata: Metadata = {
  title: "Campus Accesible",
  description:
    "Navegación accesible dentro del campus universitario: rutas sin barreras, ascensores, rampas y más.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className="h-full">
      <body className="min-h-full flex flex-col bg-[var(--ca-bg)] text-[var(--ca-text)]">
        <a href="#main-content" className="skip-link">
          Saltar al contenido principal
        </a>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
