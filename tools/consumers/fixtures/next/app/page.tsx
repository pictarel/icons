// Server component: icons render on the server with no "use client" boundary.
import { CheckIcon, ShareIcon } from '@pictarel/react'
import RedoIcon from '@pictarel/react/registre/redo'
import { Toggle } from './toggle'

export default function Page() {
  return (
    <main>
      <ShareIcon id="server-share" accent="#e11d48" title="Share" />
      <CheckIcon id="server-check" bold />
      <RedoIcon id="server-redo" className="flip" />
      <Toggle />
    </main>
  )
}
