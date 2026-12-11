import { Platform } from 'nitro-ui-core'
import { Icon, Image, Widgets, type IconProps } from 'nitro-ui-widgets'

const starIcon: IconProps['image'] = Platform.select({
  ios: { sfSymbol: 'star.fill' },
  android: { materialSymbol: 'star' },
})

export const icon = <Icon image={starIcon} size={16} color="#FBBF24" />
export const asset = <Image source={{ asset: 'badge.png' }} contentMode="fill" width={48} height={48} cornerRadius={10} />
export const keyed = <Image source={{ key: 'avatar' }} contentMode="fill" width={48} height={48} cornerRadius={24} />

export async function preload(user: { avatarURL: string }) {
  await Widgets.preloadImages([{ key: 'avatar', url: user.avatarURL }])
  Widgets.reloadTimelines('profile')
  Widgets.removeImage('avatar')
}
