import "@fontsource-variable/manrope";
import "./style.css";
import "./portal.css";
import "./explore.css";
import "./home.css";
import "./extras.css";
import "./tour.css";
import "./frames.css";
import "./play.css";
import "./theme.css";
import "./study.css";
import "./palette.css";
import "./journey.css";
export const metadata = {
  icons: {
    icon: (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/skillmirror-mark.svg",
    apple: (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/skillmirror-mark.png",
  },
  description:
    "Explore careers, build a personal study roadmap and practise job interviews with SkillMirror.",
  title: "SkillMirror — Find your fit. Build your future.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Set the palette before the first paint, including on static exports. */}
        <script dangerouslySetInnerHTML={{ __html: `
          (() => {
            let theme;
            try { theme = localStorage.getItem("skillmirror.theme"); } catch {}
            document.documentElement.dataset.theme =
              theme === "dark" || theme === "light" ? theme :
              matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
          })();
        ` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
