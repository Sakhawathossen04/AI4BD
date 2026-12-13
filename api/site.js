// Force hosted protections even if the host omits environment metadata.
process.env.AI4BD_HOSTED = '1'
const site = import('../src/server.mjs')
export default async function handler(req, res) {
  return (await site).default(req, res)
}
