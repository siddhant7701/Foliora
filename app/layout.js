import "./globals.css";

export const metadata = {
  metadataBase: new URL("https://foliora.in"),
  title: "Foliora — Turn your resume into a portfolio in 2 minutes",
  description:
    "Upload your resume and GitHub. Foliora's AI writes the copy, builds case studies, adds SEO, and gives you a deployable portfolio you fully own. Free APIs, no keys.",
  keywords: ["AI portfolio generator", "developer portfolio", "resume to website", "Foliora"],
  openGraph: {
    title: "Foliora — AI Portfolio Generator",
    description: "Resume + GitHub → a deployable portfolio in 2 minutes. Free, keyless AI.",
    url: "https://foliora.in",
    siteName: "Foliora",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Foliora — AI Portfolio Generator" },
};

export const viewport = { themeColor: "#07070b" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
        />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
