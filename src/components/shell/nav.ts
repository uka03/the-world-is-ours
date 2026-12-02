import { Compass, Map, Flag, MapPin, Route, ListChecks, Sparkles, Wallet, BookOpen, FileText, Award, Settings, type LucideIcon } from "lucide-react";

export const NAV: { href: string; label: string; icon: LucideIcon; mobile?: boolean }[] = [
  { href: "/overview", label: "Overview", icon: Compass, mobile: true },
  { href: "/map", label: "World Map", icon: Map, mobile: true },
  { href: "/countries", label: "Countries", icon: Flag },
  { href: "/destinations", label: "Destinations", icon: MapPin },
  { href: "/itinerary", label: "Itinerary", icon: Route, mobile: true },
  { href: "/bucket-list", label: "Bucket List", icon: ListChecks, mobile: true },
  { href: "/experiences", label: "Experiences", icon: Sparkles },
  { href: "/budget", label: "Budget", icon: Wallet },
  { href: "/journal", label: "Travel Journal", icon: BookOpen },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/achievements", label: "Achievements", icon: Award },
  { href: "/settings", label: "Settings", icon: Settings },
];
