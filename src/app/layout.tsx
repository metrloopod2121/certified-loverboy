import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import TelegramInit from "@/components/TelegramInit";
import NavBar from "@/components/NavBar";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { LangProvider } from "@/hooks/useLang";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "certified loverboy",
  description: "Date ideas for two",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
        <TelegramInit />
        <AnalyticsTracker />
        <LangProvider>
          <main
            className="flex-1 overflow-y-auto"
            style={{
              paddingTop: "calc(var(--safe-top) + var(--content-top-gap))",
              paddingBottom: "calc(var(--safe-bottom) + 82px)",
            }}
          >
            {children}
          </main>
          <NavBar />
        </LangProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `window.setTimeout(function () {
              var splash = document.getElementById("app-auth-splash");
              if (!splash) return;
              splash.style.flexDirection = "column";
              splash.style.gap = "16px";
              var message = document.createElement("p");
              message.textContent = "Приложение не загрузилось. Попробуй обновить страницу.";
              message.style.textAlign = "center";
              message.style.padding = "0 24px";
              var button = document.createElement("button");
              button.type = "button";
              button.textContent = "Обновить";
              button.style.cssText = "border-radius:999px;padding:12px 24px;background:#1c1a17;color:#fff9ee;font-weight:600";
              button.onclick = function () {
                var url = new URL(window.location.href);
                url.searchParams.set("reload", String(Date.now()));
                window.location.replace(url.toString());
              };
              splash.append(message, button);
            }, 16000);`,
          }}
        />
      </body>
    </html>
  );
}
