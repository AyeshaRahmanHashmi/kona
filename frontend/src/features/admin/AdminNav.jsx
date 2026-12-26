import SubNav from '@/components/ui/SubNav';
import { ADMIN_LINKS } from '@/lib/constants';

export default function AdminNav() {
  return <SubNav links={ADMIN_LINKS} />;
}
