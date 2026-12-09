'use client'

import { useState } from 'react'
import { StatusSuccessFilledIcon, StatusErrorFilledIcon } from '@pictarel/react'

export function Toggle() {
  const [ok, setOk] = useState(true)
  const Icon = ok ? StatusSuccessFilledIcon : StatusErrorFilledIcon
  return (
    <button type="button" onClick={() => setOk(!ok)}>
      <Icon id="client-status" size={20} color={ok ? '#15803d' : '#b91c1c'} aria-label={ok ? 'Valid' : 'Invalid'} />
    </button>
  )
}
