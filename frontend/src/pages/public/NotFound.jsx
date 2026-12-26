import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container page">
      <h2>This corner does not exist</h2>
      <p className="lead">The page you are looking for has moved or never was.</p>
      <Link className="btn" to="/">Back home</Link>
    </div>
  );
}
