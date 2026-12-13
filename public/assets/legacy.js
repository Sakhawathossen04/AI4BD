{
  const fragment = location.hash.slice(1)
  const role = new URLSearchParams(location.search).get('role')
  const where = location.pathname
  let dest = '/'
  if (where.endsWith('programs.html'))
    dest = ['ai-ml', 'ai-marketing', 'ai-product'].includes(fragment)
      ? '/programs/' + fragment
      : fragment === 'faq'
        ? '/faq?topic=programs'
        : fragment === 'apply'
          ? '/apply'
          : '/programs'
  else if (where.endsWith('partner.html'))
    dest =
      role === 'mentor'
        ? '/mentorship/apply'
        : role === 'investor'
          ? '/sponsor?role=investor'
          : role === 'student'
            ? '/contact?topic=fellowship'
            : role === 'academic'
              ? '/partners/inquiry?role=academic'
              : fragment === 'mentors'
                ? '/mentorship'
                : fragment === 'inquiry'
                  ? '/partners/inquiry'
                  : '/partners'
  else
    dest =
      {
        impact: '/impact',
        ethics: '/learn/bangla-ai-simulator',
        sandbox: '/learn/bangla-ai-simulator',
        fellowships: '/programs',
        faq: '/faq',
        apply: '/apply',
      }[fragment] || '/'
  location.replace(
    (where.startsWith('/bn/') ? '/bn' : '') +
      (typeof dest === 'string' ? dest : '/'),
  )
}
