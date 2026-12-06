import type { ReactNode } from 'react'

export const metadata = { title: 'Pictarel Next.js consumer' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
