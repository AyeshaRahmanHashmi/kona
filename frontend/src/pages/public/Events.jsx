import PageHead from '@/components/ui/PageHead';
import EventList from '@/features/events/EventList';

export default function Events() {
  return (
    <div className="container page">
      <PageHead title="Events" lead="Silent sprints, late nights and book swaps." />
      <EventList />
    </div>
  );
}
