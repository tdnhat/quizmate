import { lazy } from 'react';

export const LibraryPage = lazy(() => import('./containers/library.container'));
export const StudioOverview = lazy(() =>
	import('./containers/studio-projects').then((m) => ({ default: m.StudioOverview })),
);
export const PersonalProjects = lazy(() =>
	import('./containers/studio-projects').then((m) => ({ default: m.PersonalProjects })),
);
export const HostPickerPage = lazy(() => import('./containers/host-picker.container'));
