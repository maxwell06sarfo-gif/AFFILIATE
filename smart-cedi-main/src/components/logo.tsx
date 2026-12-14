import logo from "@/assets/smart-cedi-logo.jpg";

type LogoProps = {
  className?: string;
  decorative?: boolean;
};

export function Logo({ className = "h-12 w-12", decorative = false }: LogoProps) {
  return (
    <img
      src={logo}
      alt={decorative ? "" : "Smart Cedi"}
      className={`${className} object-contain`}
    />
  );
}
