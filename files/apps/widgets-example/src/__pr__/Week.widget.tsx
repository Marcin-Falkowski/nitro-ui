function Box(props: { values: number[]; children?: unknown }) {
  return null as any
}

export default function Week({ n }: { n: number }) {
  const values = [n, n * 2]
  return <Box values={values}><Box values={[1]} /></Box>
}
