import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import { ThemeProvider } from './design-system/theme';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ThemeProvider>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </ThemeProvider>
);
