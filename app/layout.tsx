import { HtmlShell } from './components/HtmlShell';

import '@/app/globals.css';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <HtmlShell>{children}</HtmlShell>;
}
