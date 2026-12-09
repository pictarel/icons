import { flushSync, hydrate } from 'svelte'
import App from './App.svelte'

export function hydrateApp(target, props) {
  const app = hydrate(App, { target, props })
  flushSync()
  return app
}
