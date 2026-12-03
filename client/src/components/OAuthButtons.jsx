import { useEffect, useState } from 'react';
import { getOAuthProviders } from '../api/oauth.js';

export default function OAuthButtons() {
  const [githubEnabled, setGithubEnabled] = useState(false);

  useEffect(() => {
    let mounted = true;
    getOAuthProviders()
      .then((providers) => {
        if (mounted) setGithubEnabled(providers.github === true);
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  if (!githubEnabled) return null;

  return (
    <div className="space-y-4">
      <a
        href="/api/auth/oauth/github"
        className="inline-flex min-h-12 w-full items-center justify-center rounded-[.625rem] border border-line bg-paper px-5 py-2.5 text-base font-bold text-ink transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500"
      >
        Continue with GitHub
      </a>
      <div className="flex items-center gap-3 text-xs text-slate-500" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        <span>or</span>
        <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}
