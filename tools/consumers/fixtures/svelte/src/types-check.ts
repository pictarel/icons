import type { ComponentProps } from 'svelte'
import { CheckIcon, ShareIcon, type PictarelIcon } from '@pictarel/svelte'
import CloseXIcon from '@pictarel/svelte/registre/close-x'

export const toolbar: PictarelIcon[] = [ShareIcon, CheckIcon, CloseXIcon]
export const bold: ComponentProps<typeof CheckIcon> = { bold: true, size: 20, 'aria-label': 'Done', class: 'x' }
// @ts-expect-error bold is not available on ShareIcon
export const notBold: ComponentProps<typeof ShareIcon> = { bold: true }
// @ts-expect-error size is a number or a string
export const badSize: ComponentProps<typeof ShareIcon> = { size: true }
