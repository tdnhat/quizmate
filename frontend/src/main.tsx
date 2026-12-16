import { language } from '@/lib/language';
import '@/styles/tailwind.css';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/app';

document.documentElement.lang = language;
createRoot(document.getElementById('root')!).render(<App />);
