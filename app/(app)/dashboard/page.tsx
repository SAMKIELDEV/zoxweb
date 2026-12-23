import type { Metadata } from "next";
import { HomeContent } from "@/components/home/HomeContent";

export const metadata: Metadata = { title: "Home" };

/** Home: the wallet, how today went, and the last two weeks. The title is in HomeContent, because the line under it says which number is connected. */
export default function HomePage() {
  return <HomeContent />;
}
