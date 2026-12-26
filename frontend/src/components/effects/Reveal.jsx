import { useReveal } from '@/hooks/useReveal';

/** Fades and lifts its children into view on scroll. <Reveal delay={120}>...</Reveal> */
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useReveal();
  return <Tag ref={ref} className={`reveal ${className}`.trim()} style={{ '--delay': `${delay}ms` }} {...rest}>{children}</Tag>;
}
