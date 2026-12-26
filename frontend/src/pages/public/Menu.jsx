import PageHead from '@/components/ui/PageHead';
import MenuList from '@/features/menu/MenuList';

export default function Menu() {
  return (
    <div className="container page">
      <PageHead title="Menu" lead="Slow coffee, proper tea and something to keep you going." />
      <MenuList />
    </div>
  );
}
