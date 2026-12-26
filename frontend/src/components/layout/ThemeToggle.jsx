import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';

export default function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const toast = useToast();
  return (
    <button
      className="btn ghost sm"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      onClick={() => { toggle(); toast(`Switched to ${theme === 'dark' ? 'light' : 'dark'} mode`); }}
    >
      {theme === 'dark' ? '☀ Light' : '☾ Dark'}
    </button>
  );
}
