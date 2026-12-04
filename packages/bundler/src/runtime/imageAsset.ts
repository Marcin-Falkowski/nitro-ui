import { ImageFactory, ImageLoader } from 'nitro-ui-renderer/hybrids'
import assetFile from 'nitro:asset-file'
import assetName from 'nitro:asset-name'

declare const __nitroUIBundlePath: string | undefined

// Read while the bundle that carries this image is evaluating, before a later file can replace the global.
const bundlePath = typeof __nitroUIBundlePath === 'string' ? __nitroUIBundlePath : undefined

const load = async () => {
  // SVGs, and JavaScript that didn't start from a file, load from native resources only.
  if (assetFile === '' || bundlePath === undefined) return { resourceName: assetName }
  // Names hash the image's contents, so a copy in the app build is never stale.
  if (ImageFactory.hasResource(assetName)) return { resourceName: assetName }
  // A downloaded bundle carries the images the app build didn't package in `assets` next to itself.
  const directory = bundlePath.slice(0, bundlePath.lastIndexOf('/'))
  return ImageFactory.loadFromFileAsync(`${directory}/assets/${assetFile}`)
}
const image = new ImageLoader(load)

export default image
