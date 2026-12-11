import { useEffect, useState } from 'react';
import api from '../api';

/** Photos need the login token, so we fetch them as a blob instead of a plain <img src>. */
export default function AuthImage({ name, className = '' }: { name: string; className?: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let alive = true;
    let u = '';
    api.get(`/files/${name}`, { responseType: 'blob' })
      .then((r) => { if (alive) { u = URL.createObjectURL(r.data); setUrl(u); } })
      .catch(() => {});
    return () => { alive = false; if (u) URL.revokeObjectURL(u); };
  }, [name]);
  if (!url) return <div className={`bg-stone-200 animate-pulse rounded ${className}`} />;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      <img src={url} alt="site" className={`object-cover rounded ${className}`} />
    </a>
  );
}
