import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { router } from '@/app/router';
import { appConfig } from '@/config/appConfig';
import { bootstrapSession } from '@/services/session/bootstrapSession';
import { sessionManager } from '@/services/session/sessionManager';

document.title = appConfig.name;

// The session manager navigates through the router without importing UI code.
sessionManager.registerNavigator((path) => void router.navigate(path, { replace: true }));
// Restore the session from the refresh cookie; routes show a skeleton until this settles.
void bootstrapSession();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
