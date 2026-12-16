import "./globals.css";

export const metadata = {
  title: "AstraChat — AI Assistant",
  description: "A thoughtful space to think, create, and explore with AI.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/60 font-sans text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-900 motion-reduce:scroll-auto">
        {children}
      </body>
    </html>
  );
}
