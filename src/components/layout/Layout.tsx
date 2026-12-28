import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import styles from './Layout.module.css';

export function Layout() {
  return (
    <>
      <header className={styles.header}>
        <Link to="/" className={`touchArea ${styles.logo}`}>
          CERTICOS BOOKS
        </Link>
        <nav className={styles.nav}>
          <NavLink to="/" className="touchArea">
            도서 검색
          </NavLink>
          <NavLink to="/favorites" className="touchArea">
            내가 찜한 책
          </NavLink>
        </nav>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}
