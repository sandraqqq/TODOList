import { NavLink } from "react-router-dom";
import styles from "./NavBar.module.css";

export default function NavBar() {
  return (
    <nav className={styles.navbar} aria-label="Основная навигация">
      <NavLink to="/" end>✓ Список задач</NavLink>
    </nav>
  );
}
