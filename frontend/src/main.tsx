import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './app.tsx';
import { createAppRouter } from './router.tsx';
import { makeStore } from './store/store.ts';

const container = document.getElementById('root');
if (!container) {
  throw new Error('The page has no #root element.');
}

createRoot(container).render(
  <StrictMode>
    <App store={makeStore()} router={createAppRouter()} />
  </StrictMode>,
);
