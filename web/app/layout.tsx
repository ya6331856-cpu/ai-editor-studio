import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'AI Video Studio', description: 'Turn long-form scripts into finished videos with an automated production workflow.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
