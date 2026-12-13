
import { useEffect } from "react";
import AppRoutes from "./routes/AppRoutes";
import { applyTheme, useThemeStore } from "./store/themeStore";

function App() {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    applyTheme(theme);

    if (theme !== "system") return undefined;

    const colorScheme = window.matchMedia("(prefers-color-scheme: light)");
    const updateTheme = () => applyTheme(theme);
    colorScheme.addEventListener("change", updateTheme);

    return () => colorScheme.removeEventListener("change", updateTheme);
  }, [theme]);

  return <AppRoutes />;
}

export default App;