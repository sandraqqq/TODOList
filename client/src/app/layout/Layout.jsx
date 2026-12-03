import { useEffect, useState } from "react";
import { Outlet, Link } from "react-router-dom";
import styles from "./Layout.module.css";

function initialTheme() {
  const saved = document.cookie
    .split("; ")
    .find((value) => value.startsWith("todo-theme="))
    ?.split("=")[1];
  return saved === "light" || saved === "dark"
    ? saved
    : window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
}

export default function Layout() {
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.cookie =
      "todo-theme=" + theme + "; Max-Age=31536000; Path=/; SameSite=Lax";
  }, [theme]);
  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            Тихий план
          </Link>
          <button
            type="button"
            className={styles.themeButton}
            aria-label={
              theme === "light"
                ? "Включить тёмную тему"
                : "Включить светлую тему"
            }
            onClick={() =>
              setTheme((current) => (current === "light" ? "dark" : "light"))
            }
          >
            <span>{theme === "light" ? "Тёмная тема" : "Светлая тема"}</span>
          </button>
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
