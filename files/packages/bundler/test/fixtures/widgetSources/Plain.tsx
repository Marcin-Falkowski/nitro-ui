function Plain({ title }: { title: string }) {
  return <view>{title}</view>
}

export default function render(title: string) {
  return <Plain title={title} />
}
