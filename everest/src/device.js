// What the player holds. Phones and tablets get touch wording, a stick that
// appears under the thumb, smaller textures and a picture size that follows the
// frame rate. Add ?quality=high or ?quality=low to the address to compare.
const has=q=>!!globalThis.matchMedia?.(q).matches
export let touch=has('(pointer:coarse)')
const asked=globalThis.location?new URLSearchParams(location.search).get('quality'):null
export const lite=asked?asked==='low':touch
// A sentence for fingers and one for the keyboard.
export const words=(finger,keys)=>touch?finger:keys
const mark=()=>globalThis.document?.documentElement.classList.toggle('touch',touch)
mark()
// Laptops with a touch screen: whatever was used last counts.
globalThis.addEventListener?.('pointerdown',e=>{const t=e.pointerType==='touch';if(t!==touch){touch=t;mark()}},{capture:true,passive:true})
