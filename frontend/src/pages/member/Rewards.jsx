import RewardsPanel from '@/features/rewards/RewardsPanel';
import MemberNav from './MemberNav';

export default function Rewards() {
  return (
    <div className="container page">
      <MemberNav />
      <h2>Rewards</h2>
      <RewardsPanel />
    </div>
  );
}
