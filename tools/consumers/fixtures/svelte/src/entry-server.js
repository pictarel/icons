import { render } from 'svelte/server'
import * as Icons from '@pictarel/svelte'
import * as Registre from '@pictarel/svelte/registre'
import DeepCheck from '@pictarel/svelte/registre/check'
import App from './App.svelte'

export const icons = Icons
export const sameModule = Icons.CheckIcon === DeepCheck && Registre.CheckIcon === DeepCheck
export const renderIcon = (name, props) => render(Icons[name], { props }).body
export const renderApp = (props) => render(App, { props }).body
