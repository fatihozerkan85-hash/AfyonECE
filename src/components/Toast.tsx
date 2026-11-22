import { useEffect, useState } from 'react';

let showFn: ((msg: string) => void) | null = null;

export function toast(msg: string) {
  showFn?.(msg);
}

export function ToastHost() {
  const [msg, setMsg] = useState('');
  const [on, setOn] = useState(false);

  useEffect(() => {
    let timer: number;
    showFn = (m: string) => {
      setMsg(m);
      setOn(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setOn(false), 3600);
    };
    return () => {
      showFn = null;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className={`toast${on ? ' is-on' : ''}`} id="toast" role="status" aria-live="polite">
      {msg}
    </div>
  );
}
