import { lazy } from 'react';

export const LoginPage = lazy(() => import('./containers/login.container'));
export const RegisterPage = lazy(() => import('./containers/register.container'));
export const SettingsPage = lazy(() => import('./containers/settings.container'));
