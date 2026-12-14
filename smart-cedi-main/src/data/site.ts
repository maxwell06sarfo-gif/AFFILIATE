export const SITE = {
  name: "Smart Cedi",
  email: "Smartcedishop@gmail.com",
  emailHref: "mailto:Smartcedishop@gmail.com",
  tagline: "Practical money, academic and student-life tools for Ghanaian university students.",
} as const;

export const SOCIALS = [
  { label: "X", href: "https://x.com/smartcedigh?s=11" },
  { label: "TikTok", href: "https://www.tiktok.com/@smartcedi" },
  { label: "Facebook", href: "https://www.facebook.com/share/1Jpnvuford/?mibextid=wwXIfr" },
  {
    label: "Instagram",
    href: "https://www.instagram.com/smart_cedi?stkn=c21jMGNrd3ViN2Rl&utm_source=qr",
  },
] as const;

export const STUDENT_HUB_URL = "https://swift-lilac-hub.grok.me";

export const NAV = [
  { label: "Home", to: "/" as const },
  { label: "Products", to: "/products" as const },
  { label: "About", to: "/about" as const },
  { label: "FAQ", to: "/faq" as const },
  { label: "Contact", to: "/contact" as const },
  { label: "Student Hub", href: STUDENT_HUB_URL },
] as const;
