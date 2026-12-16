const THEME_SCRIPT = `
(function () {
  var storedMode = localStorage.getItem("swap-theme");
  var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  var mode = storedMode || (prefersDark ? "dark" : "light");
  if (mode === "dark") document.documentElement.classList.add("dark");

  var storedColor = localStorage.getItem("swap-color-theme") || "ocean";
  document.documentElement.setAttribute("data-theme", storedColor);

  // Scroll reveal (components/RevealOnScroll.js): public pages only, and not for visitors who
  // reduce motion.
  if (
    !/^\\/admin(\\/|$)/.test(window.location.pathname) &&
    "IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    document.documentElement.classList.add("reveal-ready");
  }
})();
`;

export default function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
}
