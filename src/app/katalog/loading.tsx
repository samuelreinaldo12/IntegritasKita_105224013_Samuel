import styles from "./katalog.module.css";

export default function Loading() {
  return (
    <main className={styles.main} aria-busy="true">
      <span className={styles.srOnly}>Memuat katalog…</span>
      <div className={styles.skeletonTitle} />
      <div className={styles.skeletonLine} />
      <div className={styles.skeletonGrid} aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <div className={styles.skeletonCard} key={index}>
            <div className={styles.skeletonLine} />
            <div className={styles.skeletonLine} />
            <div className={styles.skeletonLine} />
          </div>
        ))}
      </div>
    </main>
  );
}
