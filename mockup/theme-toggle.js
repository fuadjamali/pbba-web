(function () {
  var stored = localStorage.getItem("swap-theme");
  var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  var theme = stored || (prefersDark ? "dark" : "light");
  if (theme === "dark") document.documentElement.classList.add("dark");

  window.toggleSwapTheme = function () {
    var isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("swap-theme", isDark ? "dark" : "light");
  };
})();
