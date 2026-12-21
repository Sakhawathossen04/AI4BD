import { write, close, enabled } from '../src/db.mjs'
import { installPilot } from '../src/marketing-course.mjs'
if (!enabled) throw Error('Configure the target database first.')
try {
  console.log(await write(installPilot) ? 'Installed the first course and published edition 1.' : 'Course already exists. No changes.')
} finally { await close() }
