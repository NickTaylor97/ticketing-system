import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import AppThemeProvider from "./components/AppThemeProvider";

export const metadata: Metadata = {
  title: "Gather — Good times start here",
  description:
    "Discover live music, food, art, and unforgettable experiences in Auckland. Find your next great event with Gather.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={GeistSans.variable}>
      <body>
        <AppRouterCacheProvider>
          <AppThemeProvider>{children}</AppThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
