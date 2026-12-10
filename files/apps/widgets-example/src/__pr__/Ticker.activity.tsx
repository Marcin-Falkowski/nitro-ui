function Box(props: { values: number[] }) {
  return null as any
}

export default function Ticker({ n }: { n: number }) {
  const values = [n, n * 3]
  return <Box values={values} />
}
