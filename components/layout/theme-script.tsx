/**
 * Theme script component to prevent flash of incorrect theme
 * This must be rendered in the <head> before the body
 */
export function ThemeScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
          try {
            const theme = localStorage.getItem('grampsjs_theme') || 'system';
            const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            const effectiveTheme = theme === 'system' ? systemTheme : theme;
            if (effectiveTheme === 'dark') {
              document.documentElement.classList.add('dark');
            } else {
              document.documentElement.classList.remove('dark');
            }
          } catch (e) {
            console.error('Error setting theme:', e);
          }
        `,
      }}
    />
  )
}
