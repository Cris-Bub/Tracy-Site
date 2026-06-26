import type { Metadata, Viewport } from "next";
import "./globals.css";

// Set NEXT_PUBLIC_SITE_URL to the real domain before launch so OG/Twitter
// image URLs resolve absolutely (link previews break with the placeholder).
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://slice-hause.example";
const OG_IMAGE = "/assets/photos/slice-smilingWithClippers-studio.jpg";
const TITLE = "Slice Hause — book a cut with Tracy ✂";
const DESC = "Fresh cuts, high-end fades. Walk in a guy, walk out that guy.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "slice hause",
  description: DESC,
  applicationName: "Slice Hause OS",
  openGraph: {
    type: "website",
    siteName: "Slice Hause",
    title: TITLE,
    description: DESC,
    images: [{ url: OG_IMAGE, alt: "Tracy at the chair" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESC,
    images: [OG_IMAGE],
  },
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: "#14110e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
