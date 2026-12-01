import Brand from '../components/Brand.jsx';
import Button from '../components/Button.jsx';
import usePageTitle from '../utils/usePageTitle.js';

export function NotFoundPage() {
  usePageTitle('Page not found');

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] gap-6 p-6 sm:p-10">
      <Brand />
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center pb-16 text-center">
        <h1 className="page-heading">404 · Page not found</h1>
        <p className="mt-3 text-sm text-slate-700">This page might have been moved or deleted.</p>
        <Button to="/" className="mt-6">Back to home</Button>
      </div>
    </main>
  );
}
