import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (<><SmoothScroll /><SiteHeader /><main className="pt-20">{children}</main><SiteFooter /></>);
}
