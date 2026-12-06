import { useRef, type ComponentProps } from 'react'
import { CheckIcon, ShareIcon, StatusSuccessFilledIcon, type PictarelIcon } from '@pictarel/react'
import CloseXIcon from '@pictarel/react/registre/close-x'
import { RedoIcon } from '@pictarel/react/registre'

// Types: every icon shares the base props; bold only where the collection allows it.
const toolbar: PictarelIcon[] = [ShareIcon, CheckIcon, CloseXIcon, RedoIcon]
const boldProps: ComponentProps<typeof CheckIcon> = { bold: true, size: 20, 'aria-label': 'Done' }
// @ts-expect-error bold is not available on ShareIcon
const notBold: ComponentProps<typeof ShareIcon> = { bold: true }
// @ts-expect-error size is a number or a string
const badSize: ComponentProps<typeof ShareIcon> = { size: true }

export function App() {
  const ref = useRef<SVGSVGElement>(null)
  return (
    <main>
      <ShareIcon ref={ref} className="icon" accent="#e11d48" title="Share" onClick={() => ref.current?.focus()} />
      <CheckIcon {...boldProps} />
      <StatusSuccessFilledIcon color="#15803d" size="1.5em" />
      {toolbar.map((Icon, i) => <Icon key={i} size={16} />)}
      <span hidden>{JSON.stringify([notBold, badSize])}</span>
    </main>
  )
}
