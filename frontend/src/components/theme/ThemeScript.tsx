export function ThemeScript() {
  const script = `
    (function() {
      const key = 'app-theme';
      const stored = localStorage.getItem(key);
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const dark = stored === 'dark' || (stored !== 'light' && prefersDark);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.classList.toggle('light', !dark);
    })();
  `;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
