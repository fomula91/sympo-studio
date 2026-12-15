import Link from 'next/link';
import { LogoLockup } from '@fe/shared/ui/Logo';
import styles from './NotFoundPage.module.css';

// 주소를 잃어도 브랜드와 돌아갈 길은 남긴다. 장식은 로고의 아젠다 블록을 확장했다.
export default function NotFoundPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/intro" className={styles.logo} aria-label="SYMPO STUDIO 소개로 이동">
          <LogoLockup size={36} />
        </Link>
        <span className={styles.headerNote}>심포지엄을 잇는 스튜디오</span>
      </header>
      <main className={styles.main}>
        <div className={styles.art} aria-hidden="true">
          <div className={styles.agenda}>
            <span /><span /><span />
          </div>
          <span className={styles.number}>404</span>
          <span className={styles.caption}>이 페이지는 비어 있어요</span>
        </div>
        <div className={styles.content}>
          <p className={styles.eyebrow}>PAGE NOT FOUND</p>
          <h1>찾으시는 페이지가<br />여기에 없어요.</h1>
          <p className={styles.description}>
            주소가 잘못되었거나 더 이상 제공되지 않는 페이지입니다.
            행사 안내를 받으셨다면 전달받은 링크를 다시 확인해 주세요.
          </p>
          <nav className={styles.actions} aria-label="다른 페이지로 이동">
            <Link href="/intro" className={styles.primary}>스튜디오 소개 <span aria-hidden="true">↗</span></Link>
            <Link href="/console" className={styles.secondary}>콘솔로 이동 <span aria-hidden="true">→</span></Link>
          </nav>
          <p className={styles.hint}>행사를 운영하시나요? 콘솔에서 내 행사를 확인할 수 있어요.</p>
        </div>
      </main>
      <footer className={styles.footer}>
        <span>SYMPO STUDIO</span>
        <span>하나의 행사, 이어지는 경험.</span>
      </footer>
    </div>
  );
}
