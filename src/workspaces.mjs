// Registration records the member's choice. Access is always checked separately.
export const workspaces = [
  { key: 'student', path: '/student', en: 'Student', bn: 'শিক্ষার্থী' },
  { key: 'instructor', path: '/teaching', en: 'Instructor', bn: 'শিক্ষক' },
  { key: 'business', path: '/business', en: 'Business customer', bn: 'ব্যবসায়িক গ্রাহক' },
  { key: 'admin', path: '/admin', en: 'Admin', bn: 'অ্যাডমিন' },
]
export const isWorkspace = key => workspaces.some(item => item.key === key)
export const workspaceForPath = target =>
  workspaces.find(item => item.path === '/' + target.split(/[/?#]/)[1])?.key

// Preserve course and application deep links. A new member has no staff privileges.
export function registrationDestination(workspace, target) {
  const requested = workspaceForPath(target)
  if (requested === workspace && workspace === 'student') return target
  if (requested) return workspace === 'student' ? '/student' : '/dashboard'
  return target
}
