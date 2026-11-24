import { defineWebExtConfig } from 'wxt'

// Chrome 137+ ignores --load-extension, so WXT cannot auto-launch your everyday Chrome with the extension.
// Load `.output/chrome-mv3-dev` once via chrome://extensions → Load unpacked; WXT hot-reloads it after that.
export default defineWebExtConfig({ disabled: true })
